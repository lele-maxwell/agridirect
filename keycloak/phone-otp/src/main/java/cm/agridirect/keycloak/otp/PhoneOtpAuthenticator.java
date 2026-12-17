package cm.agridirect.keycloak.otp;

import jakarta.ws.rs.core.MultivaluedMap;
import jakarta.ws.rs.core.Response;
import org.keycloak.authentication.AuthenticationFlowContext;
import org.keycloak.authentication.AuthenticationFlowError;
import org.keycloak.authentication.Authenticator;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.UserModel;
import org.keycloak.sessions.AuthenticationSessionModel;

/**
 * One sign-in step: phone number, then a one-time code. Finds the user by phone, or creates
 * one (phone-only, no password). Used for farmers, cooperatives and buyers.
 *
 * <p>Still to do before launch (see docs/architecture/architecture.md, "Auth"):
 * rate limits per phone and per IP, resend with a delay, and the real OTP channel.
 */
public class PhoneOtpAuthenticator implements Authenticator {

    static final String PHONE_ATTRIBUTE = "phone_number";
    static final int CODE_LENGTH = 6;
    static final long CODE_TTL_SECONDS = 300; // codes expire after 5 minutes
    static final int MAX_ATTEMPTS = 5;

    private static final String NOTE_PHONE = "agridirect.otp.phone";
    private static final String NOTE_HASH = "agridirect.otp.hash";
    private static final String NOTE_EXPIRES = "agridirect.otp.expires";
    private static final String NOTE_ATTEMPTS = "agridirect.otp.attempts";

    static final String PHONE_FORM = "agridirect-phone.ftl";
    static final String CODE_FORM = "agridirect-code.ftl";

    @Override
    public void authenticate(AuthenticationFlowContext context) {
        context.challenge(context.form().createForm(PHONE_FORM));
    }

    @Override
    public void action(AuthenticationFlowContext context) {
        MultivaluedMap<String, String> form = context.getHttpRequest().getDecodedFormParameters();
        if (form.containsKey("code")) {
            checkCode(context, form.getFirst("code"));
        } else {
            sendCode(context, form.getFirst("phone"));
        }
    }

    private void sendCode(AuthenticationFlowContext context, String phone) {
        if (!OtpCodes.isValidPhone(phone)) {
            Response page = context.form().setError("agridirectInvalidPhone").createForm(PHONE_FORM);
            context.failureChallenge(AuthenticationFlowError.INVALID_USER, page);
            return;
        }
        AuthenticationSessionModel session = context.getAuthenticationSession();
        String code = OtpCodes.newCode(CODE_LENGTH);
        session.setAuthNote(NOTE_PHONE, phone);
        session.setAuthNote(NOTE_HASH, OtpCodes.hash(code, session.getParentSession().getId()));
        session.setAuthNote(NOTE_EXPIRES, Long.toString(now() + CODE_TTL_SECONDS));
        session.setAuthNote(NOTE_ATTEMPTS, "0");

        String language = session.getAuthNote("kc_locale");
        OtpSender.fromEnvironment().send(phone, code, language == null ? "en" : language);
        context.challenge(context.form().setAttribute("phone", phone).createForm(CODE_FORM));
    }

    private void checkCode(AuthenticationFlowContext context, String code) {
        AuthenticationSessionModel session = context.getAuthenticationSession();
        String phone = session.getAuthNote(NOTE_PHONE);
        String expires = session.getAuthNote(NOTE_EXPIRES);
        int attempts = Integer.parseInt(orDefault(session.getAuthNote(NOTE_ATTEMPTS), "0")) + 1;
        session.setAuthNote(NOTE_ATTEMPTS, Integer.toString(attempts));

        boolean expired = expires == null || now() > Long.parseLong(expires);
        if (phone == null || expired || attempts > MAX_ATTEMPTS) {
            Response page = context.form().setError("agridirectCodeExpired").createForm(PHONE_FORM);
            context.failureChallenge(AuthenticationFlowError.EXPIRED_CODE, page);
            return;
        }
        String salt = session.getParentSession().getId();
        if (!OtpCodes.matches(session.getAuthNote(NOTE_HASH), code, salt)) {
            Response page = context.form()
                    .setAttribute("phone", phone)
                    .setError("agridirectWrongCode")
                    .createForm(CODE_FORM);
            context.failureChallenge(AuthenticationFlowError.INVALID_CREDENTIALS, page);
            return;
        }

        UserModel user = findOrCreateUser(context.getSession(), context.getRealm(), phone);
        if (!user.isEnabled()) {
            context.failure(AuthenticationFlowError.USER_DISABLED); // blocked by an admin
            return;
        }
        session.removeAuthNote(NOTE_HASH);
        context.setUser(user);
        context.success();
    }

    private static UserModel findOrCreateUser(KeycloakSession session, RealmModel realm, String phone) {
        return session.users()
                .searchForUserByUserAttributeStream(realm, PHONE_ATTRIBUTE, phone)
                .findFirst()
                .orElseGet(() -> {
                    UserModel user = session.users().addUser(realm, phone);
                    user.setEnabled(true);
                    user.setSingleAttribute(PHONE_ATTRIBUTE, phone);
                    user.setSingleAttribute("phone_number_verified", "true");
                    return user;
                });
    }

    private static long now() {
        return System.currentTimeMillis() / 1000;
    }

    private static String orDefault(String value, String fallback) {
        return value == null ? fallback : value;
    }

    @Override
    public boolean requiresUser() {
        return false;
    }

    @Override
    public boolean configuredFor(KeycloakSession session, RealmModel realm, UserModel user) {
        return true;
    }

    @Override
    public void setRequiredActions(KeycloakSession session, RealmModel realm, UserModel user) {}

    @Override
    public void close() {}
}
