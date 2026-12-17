package cm.agridirect.keycloak.otp;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.jboss.logging.Logger;

/**
 * Sends the code as an SMS through any provider with an HTTP API. The provider is chosen with
 * settings only (no code change):
 *
 * <ul>
 *   <li>{@code AGRIDIRECT_SMS_URL}: the address that accepts a message (HTTPS).
 *   <li>{@code AGRIDIRECT_SMS_AUTH}: the whole Authorization header value, for example
 *       {@code Bearer xxxx} or {@code Basic xxxx}. Optional.
 *   <li>{@code AGRIDIRECT_SMS_CONTENT_TYPE}: {@code application/json} (default) or
 *       {@code application/x-www-form-urlencoded}.
 *   <li>{@code AGRIDIRECT_SMS_BODY}: the request body with {@code {to}} and {@code {text}} where the
 *       number and the message go. The values are escaped for the content type. Default:
 *       {@code {"to":"{to}","text":"{text}"}}.
 * </ul>
 *
 * The settings hold secrets, so they come from the environment and are never logged.
 */
final class HttpSmsSender implements OtpSender {
    private static final Logger LOG = Logger.getLogger(HttpSmsSender.class);
    private static final HttpClient CLIENT =
            HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    private final URI url;
    private final String auth;
    private final String contentType;
    private final String bodyTemplate;

    HttpSmsSender(String url, String auth, String contentType, String bodyTemplate) {
        this.url = URI.create(url);
        if (!"https".equalsIgnoreCase(this.url.getScheme()) && !isLocal(this.url)) {
            throw new IllegalStateException("AGRIDIRECT_SMS_URL must be an https address");
        }
        this.auth = auth;
        this.contentType = contentType;
        this.bodyTemplate = bodyTemplate;
    }

    static HttpSmsSender fromEnvironment() {
        String url = System.getenv("AGRIDIRECT_SMS_URL");
        if (url == null || url.isBlank()) {
            throw new IllegalStateException("AGRIDIRECT_OTP_CHANNEL=sms needs AGRIDIRECT_SMS_URL");
        }
        return new HttpSmsSender(
                url,
                System.getenv("AGRIDIRECT_SMS_AUTH"),
                System.getenv().getOrDefault("AGRIDIRECT_SMS_CONTENT_TYPE", "application/json"),
                System.getenv().getOrDefault("AGRIDIRECT_SMS_BODY", "{\"to\":\"{to}\",\"text\":\"{text}\"}"));
    }

    @Override
    public void send(String phoneE164, String code, String language) {
        String body = renderBody(bodyTemplate, contentType, phoneE164, messageText(code, language));
        HttpRequest.Builder request = HttpRequest.newBuilder(url)
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", contentType)
                .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8));
        if (auth != null && !auth.isBlank()) {
            request.header("Authorization", auth);
        }
        try {
            HttpResponse<Void> response = CLIENT.send(request.build(), HttpResponse.BodyHandlers.discarding());
            if (response.statusCode() / 100 != 2) {
                // The status only: the request holds the code and the provider's secret.
                LOG.errorf("SMS provider answered %d", response.statusCode());
                throw new IllegalStateException("sms provider refused");
            }
        } catch (IOException e) {
            LOG.error("SMS provider could not be reached");
            throw new IllegalStateException("sms provider unreachable", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("sms interrupted", e);
        }
    }

    /** The text people receive. */
    static String messageText(String code, String language) {
        long minutes = PhoneOtpAuthenticator.CODE_TTL_SECONDS / 60;
        return "fr".equals(language)
                ? "AgriDirect : votre code est " + code + ". Il est valable " + minutes + " minutes. Ne le partagez pas."
                : "AgriDirect: your code is " + code + ". It is valid for " + minutes + " minutes. Do not share it.";
    }

    /** Puts the number and the message into the template, escaped for the content type. */
    static String renderBody(String template, String contentType, String to, String text) {
        boolean form = contentType.toLowerCase().startsWith("application/x-www-form-urlencoded");
        return template
                .replace("{to}", form ? urlEncode(to) : jsonEscape(to))
                .replace("{text}", form ? urlEncode(text) : jsonEscape(text));
    }

    private static String urlEncode(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }

    private static String jsonEscape(String s) {
        StringBuilder out = new StringBuilder(s.length() + 8);
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                default -> {
                    if (c < 0x20) {
                        out.append(String.format("\\u%04x", (int) c));
                    } else {
                        out.append(c);
                    }
                }
            }
        }
        return out.toString();
    }

    private static boolean isLocal(URI uri) {
        String host = uri.getHost();
        return "localhost".equals(host) || "127.0.0.1".equals(host);
    }
}
