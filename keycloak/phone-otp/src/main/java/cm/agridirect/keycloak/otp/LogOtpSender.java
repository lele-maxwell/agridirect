package cm.agridirect.keycloak.otp;

import org.jboss.logging.Logger;

/**
 * Development only: writes the code to the Keycloak log instead of sending it.
 * Refuses to run unless AGRIDIRECT_OTP_ALLOW_LOG=true, so it can never be used in production by accident.
 */
final class LogOtpSender implements OtpSender {
    private static final Logger LOG = Logger.getLogger(LogOtpSender.class);

    LogOtpSender() {
        if (!"true".equals(System.getenv("AGRIDIRECT_OTP_ALLOW_LOG"))) {
            throw new IllegalStateException(
                    "AGRIDIRECT_OTP_CHANNEL=log is for development only. Set a real channel in production.");
        }
    }

    @Override
    public void send(String phoneE164, String code, String language) {
        LOG.warnf("[DEV ONLY] one-time code for %s: %s", phoneE164, code);
    }
}
