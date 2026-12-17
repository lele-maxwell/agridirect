package cm.agridirect.keycloak.otp;

/**
 * Sends a code to a phone. One implementation per channel.
 *
 * <p>Select the sender with AGRIDIRECT_OTP_CHANNEL: {@code log} (development) or {@code sms}.
 * WhatsApp is shown as "coming soon" on the sign-in page; its sender is added here later.
 */
public interface OtpSender {
    void send(String phoneE164, String code, String language);

    /** Picks the sender from AGRIDIRECT_OTP_CHANNEL. */
    static OtpSender fromEnvironment() {
        String channel = System.getenv().getOrDefault("AGRIDIRECT_OTP_CHANNEL", "log");
        return switch (channel) {
            case "log" -> new LogOtpSender();
            case "sms" -> HttpSmsSender.fromEnvironment();
            default -> throw new IllegalStateException("Unknown AGRIDIRECT_OTP_CHANNEL: " + channel);
        };
    }
}
