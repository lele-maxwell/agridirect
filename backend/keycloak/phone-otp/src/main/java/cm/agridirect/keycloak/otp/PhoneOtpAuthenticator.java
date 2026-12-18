package cm.agridirect.keycloak.otp;

import jakarta.ws.rs.core.MultivaluedMap;
import jakarta.ws.rs.core.Response;
import org.keycloak.authentication.AuthenticationFlowContext;
import org.keycloak.authentication.AuthenticationFlowError;
import org.keycloak.authentication.Authenticator;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.UserModel;
import org.keycloak.protocol.oidc.OIDCLoginProtocol;
import org.keycloak.sessions.AuthenticationSessionModel;

/**
 * One sign-in step: phone number, then a one-time code. Finds the user by phone, or creates
 * one (phone-only, no password). Used for farmers, cooperatives and buyers.
 *
 * <p>Codes go out by SMS (WhatsApp is "coming soon"). Sending is limited per phone and per IP
 * address (see {@link SendLimiter}), and a code can be sent again after 30 seconds.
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
    private static final String NOTE_HINT_USED = "agridirect.otp.hint_used";

    static final String CHANNEL_SMS = "sms";
    static final String CHANNEL_WHATSAPP = "whatsapp";

    static final String PHONE_FORM = "agridirect-phone.ftl";
    static final String CODE_FORM = "agridirect-code.ftl";

    @Override
    public void authenticate(AuthenticationFlowContext context) {
        AuthenticationSessionModel session = context.getAuthenticationSession();
        String sent = session.getAuthNote(NOTE_PHONE);
        if (sent != null && session.getAuthNote(NOTE_HASH) != null) {
            // The page was reloaded (or the language switched) after a code went out: show the code page, send nothing.
            context.challenge(context.form().setAttribute("phone", sent).createForm(CODE_FORM));
            return;
        }
        // The app already asked for the phone number and passed it as login_hint: send the code at once.
        String hint = session.getClientNote(OIDCLoginProtocol.LOGIN_HINT_PARAM);
        if (hint != null && session.getAuthNote(NOTE_HINT_USED) == null) {
            session.setAuthNote(NOTE_HINT_USED, "1");
            String phone = hint.replaceAll("[\\s.-]", "");
            if (OtpCodes.isValidPhone(phone)) {
                sendCode(context, phone, CHANNEL_SMS, false);
                return;
            }
            context.challenge(context.form().setAttribute("phone", hint).setError("agridirectInvalidPhone").createForm(PHONE_FORM));
            return;
        }
        context.challenge(context.form().createForm(PHONE_FORM));
    }

    @Override
    public void action(AuthenticationFlowContext context) {
        MultivaluedMap<String, String> form = context.getHttpRequest().getDecodedFormParameters();
        if (form.containsKey("change")) {
            // Wrong number: forget the code that was sent and ask for the phone again (prefilled).
            AuthenticationSessionModel session = context.getAuthenticationSession();
            String phone = session.getAuthNote(NOTE_PHONE);
            session.removeAuthNote(NOTE_HASH);
            session.removeAuthNote(NOTE_PHONE);
            context.challenge(context.form().setAttribute("phone", phone == null ? "" : phone).createForm(PHONE_FORM));
        } else if (form.containsKey("resend")) {
            // "Send again" on the code page: the phone is the one already given.
            String phone = context.getAuthenticationSession().getAuthNote(NOTE_PHONE);
            sendCode(context, phone, CHANNEL_SMS, true);
        } else if (form.containsKey("code")) {
            checkCode(context, form.getFirst("code"));
        } else {
            sendCode(context, form.getFirst("phone"), form.getFirst("channel"), false);
        }
    }

    private void sendCode(AuthenticationFlowContext context, String phone, String channel, boolean resend) {
        if (CHANNEL_WHATSAPP.equals(channel)) {
            // Shown as "coming soon"; refuse here too, in case the button is forced.
            Response page = context.form().setError("agridirectWhatsappSoon").createForm(PHONE_FORM);
            context.challenge(page);
            return;
        }
        if (!OtpCodes.isValidPhone(phone)) {
            Response page = context.form().setError("agridirectInvalidPhone").createForm(PHONE_FORM);
            context.failureChallenge(AuthenticationFlowError.INVALID_USER, page);
            return;
        }
        SendLimiter.Result allowed =
                SendLimiter.SHARED.tryAcquire(phone, context.getConnection().getRemoteAddr(), now());
        if (allowed != SendLimiter.Result.OK) {
            // A plain challenge, not a failure: the person is not locked out, just asked to wait.
            String message = allowed == SendLimiter.Result.TOO_SOON
                    ? "agridirectWaitBeforeResend"
                    : "agridirectTooManyCodes";
            boolean onCodePage = resend && allowed == SendLimiter.Result.TOO_SOON;
            context.challenge(onCodePage
                    ? context.form().setAttribute("phone", phone).setError(message).createForm(CODE_FORM)
                    : context.form().setAttribute("phone", phone).setError(message).createForm(PHONE_FORM));
            return;
        }
        AuthenticationSessionModel session = context.getAuthenticationSession();
        String code = OtpCodes.newCode(CODE_LENGTH);
        session.setAuthNote(NOTE_PHONE, phone);
        session.setAuthNote(NOTE_HASH, OtpCodes.hash(code, session.getParentSession().getId()));
        session.setAuthNote(NOTE_EXPIRES, Long.toString(now() + CODE_TTL_SECONDS));
        session.setAuthNote(NOTE_ATTEMPTS, "0");

        String language = session.getAuthNote("kc_locale");
        try {
            OtpSender.fromEnvironment().send(phone, code, language == null ? "en" : language);
        } catch (RuntimeException e) {
            // The provider is down or refused: say so instead of waiting for a code that will not come.
            context.challenge(context.form().setAttribute("phone", phone).setError("agridirectSendFailed").createForm(PHONE_FORM));
            return;
        }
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
