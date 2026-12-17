package cm.agridirect.keycloak.otp;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class OtpCodesTest {

    @Test
    void codeHasTheRightLengthAndOnlyDigits() {
        for (int i = 0; i < 100; i++) {
            String code = OtpCodes.newCode(6);
            assertEquals(6, code.length());
            assertTrue(code.chars().allMatch(Character::isDigit));
        }
    }

    @Test
    void hashMatchesOnlyTheSameCodeAndSalt() {
        String hash = OtpCodes.hash("123456", "session-a");
        assertTrue(OtpCodes.matches(hash, "123456", "session-a"));
        assertTrue(OtpCodes.matches(hash, " 123456 ", "session-a"));
        assertFalse(OtpCodes.matches(hash, "123457", "session-a"));
        assertFalse(OtpCodes.matches(hash, "123456", "session-b"));
        assertFalse(OtpCodes.matches(null, "123456", "session-a"));
    }

    @Test
    void phoneMustBeE164() {
        assertTrue(OtpCodes.isValidPhone("+237600000000"));
        assertFalse(OtpCodes.isValidPhone("600000000"));
        assertFalse(OtpCodes.isValidPhone("+0123"));
        assertFalse(OtpCodes.isValidPhone(null));
    }
}
