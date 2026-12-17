package cm.agridirect.keycloak.otp;

/**
 * Sends a code to a phone. One implementation per channel.
 *
 * <p>OPEN DECISION: the OTP channel (SMS gateway, Twilio, or WhatsApp authentication
 * messages) is not chosen yet. Add the real sender here once it is, and select it with
 * the AGRIDIRECT_OTP_CHANNEL environment variable.
 */
public interface OtpSender {
    void send(String phoneE164, String code, String language);

    /** Picks the sender from AGRIDIRECT_OTP_CHANNEL. */
    static OtpSender fromEnvironment() {
        String channel = System.getenv().getOrDefault("AGRIDIRECT_OTP_CHANNEL", "log");
        return switch (channel) {
            case "log" -> new LogOtpSender();
            // case "sms" -> new SmsOtpSender(...);         // TODO once the provider is chosen
            // case "whatsapp" -> new WhatsAppOtpSender(...); // TODO once the provider is chosen
            default -> throw new IllegalStateException("Unknown AGRIDIRECT_OTP_CHANNEL: " + channel);
        };
    }
}
