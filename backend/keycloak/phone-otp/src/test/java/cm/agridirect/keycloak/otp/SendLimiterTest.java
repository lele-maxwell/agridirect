package cm.agridirect.keycloak.otp;

import static cm.agridirect.keycloak.otp.SendLimiter.Result.IP_LIMIT;
import static cm.agridirect.keycloak.otp.SendLimiter.Result.OK;
import static cm.agridirect.keycloak.otp.SendLimiter.Result.PHONE_LIMIT;
import static cm.agridirect.keycloak.otp.SendLimiter.Result.TOO_SOON;
import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class SendLimiterTest {
    private static final String A = "+237600000001";

    @Test
    void threeCodesPerPhoneInFifteenMinutes() {
        SendLimiter l = new SendLimiter();
        assertEquals(OK, l.tryAcquire(A, "1.1.1.1", 1000));
        assertEquals(OK, l.tryAcquire(A, "1.1.1.1", 1040));
        assertEquals(OK, l.tryAcquire(A, "1.1.1.1", 1080));
        assertEquals(PHONE_LIMIT, l.tryAcquire(A, "1.1.1.1", 1120));
        // Fifteen minutes after the first one, there is room again.
        assertEquals(OK, l.tryAcquire(A, "1.1.1.1", 1000 + 900));
    }

    @Test
    void thirtySecondsBetweenTwoCodes() {
        SendLimiter l = new SendLimiter();
        assertEquals(OK, l.tryAcquire(A, "1.1.1.1", 1000));
        assertEquals(TOO_SOON, l.tryAcquire(A, "1.1.1.1", 1029));
        assertEquals(OK, l.tryAcquire(A, "1.1.1.1", 1030));
    }

    @Test
    void aRefusedAskIsNotCounted() {
        SendLimiter l = new SendLimiter();
        l.tryAcquire(A, "1.1.1.1", 1000);
        for (int i = 0; i < 20; i++) {
            assertEquals(TOO_SOON, l.tryAcquire(A, "1.1.1.1", 1001 + i));
        }
        assertEquals(OK, l.tryAcquire(A, "1.1.1.1", 1030));
        assertEquals(OK, l.tryAcquire(A, "1.1.1.1", 1060));
    }

    @Test
    void tenCodesPerAddressInAnHourWhateverThePhone() {
        SendLimiter l = new SendLimiter();
        for (int i = 0; i < 10; i++) {
            assertEquals(OK, l.tryAcquire("+23760000" + String.format("%04d", i), "2.2.2.2", 5000 + i));
        }
        assertEquals(IP_LIMIT, l.tryAcquire("+237600009999", "2.2.2.2", 5100));
        assertEquals(OK, l.tryAcquire("+237600009999", "3.3.3.3", 5100));
        assertEquals(OK, l.tryAcquire("+237600009999", "2.2.2.2", 5000 + 3600));
    }

    @Test
    void anotherPhoneIsNotAffected() {
        SendLimiter l = new SendLimiter();
        l.tryAcquire(A, "1.1.1.1", 1000);
        assertEquals(OK, l.tryAcquire("+237600000002", "1.1.1.1", 1001));
    }
}
