package cm.agridirect.keycloak.otp;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class HttpSmsSenderTest {

    @Test
    void jsonValuesAreEscaped() {
        String body = HttpSmsSender.renderBody(
                "{\"to\":\"{to}\",\"text\":\"{text}\"}", "application/json", "+237600000001", "say \"hi\"\\\n");
        assertEquals("{\"to\":\"+237600000001\",\"text\":\"say \\\"hi\\\"\\\\\\n\"}", body);
    }

    @Test
    void formValuesAreUrlEncoded() {
        String body = HttpSmsSender.renderBody(
                "To={to}&Body={text}", "application/x-www-form-urlencoded", "+237600000001", "a b&c");
        assertEquals("To=%2B237600000001&Body=a+b%26c", body);
    }

    @Test
    void messagesAreInTheReadersLanguageAndCarryTheCode() {
        assertTrue(HttpSmsSender.messageText("123456", "en").contains("123456"));
        assertTrue(HttpSmsSender.messageText("123456", "en").contains("5 minutes"));
        assertTrue(HttpSmsSender.messageText("123456", "fr").contains("valable"));
    }

    @Test
    void plainHttpIsRefusedExceptForTheLocalMachine() {
        assertThrows(
                IllegalStateException.class,
                () -> new HttpSmsSender("http://sms.example.com/send", null, "application/json", "{}"));
    }

    @Test
    void postsTheMessageWithTheAuthorizationHeaderAndFailsOnRefusal() throws Exception {
        AtomicReference<String> body = new AtomicReference<>();
        AtomicReference<String> auth = new AtomicReference<>();
        int[] status = {200};
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/send", ex -> {
            body.set(new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            auth.set(ex.getRequestHeaders().getFirst("Authorization"));
            ex.sendResponseHeaders(status[0], -1);
            ex.close();
        });
        server.start();
        try {
            String url = "http://127.0.0.1:" + server.getAddress().getPort() + "/send";
            HttpSmsSender sender = new HttpSmsSender(
                    url, "Bearer test-token", "application/json", "{\"to\":\"{to}\",\"text\":\"{text}\"}");
            sender.send("+237600000001", "123456", "en");
            assertTrue(body.get().contains("+237600000001"));
            assertTrue(body.get().contains("123456"));
            assertEquals("Bearer test-token", auth.get());

            status[0] = 500;
            assertThrows(IllegalStateException.class, () -> sender.send("+237600000001", "123456", "en"));
        } finally {
            server.stop(0);
        }
    }
}
