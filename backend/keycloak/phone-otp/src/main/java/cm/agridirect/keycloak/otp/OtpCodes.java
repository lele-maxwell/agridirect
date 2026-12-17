package cm.agridirect.keycloak.otp;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.regex.Pattern;

/** Small helpers for codes and phone numbers. No Keycloak types, so they are easy to test. */
public final class OtpCodes {

    private static final SecureRandom RANDOM = new SecureRandom();
    /** E.164 format, e.g. +2376XXXXXXXX. The app normalises the number before sending it. */
    private static final Pattern E164 = Pattern.compile("^\\+[1-9][0-9]{7,14}$");

    private OtpCodes() {}

    /** A random code of {@code length} digits, with leading zeros kept. */
    public static String newCode(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(RANDOM.nextInt(10));
        }
        return sb.toString();
    }

    /** The code is never stored in clear text, only this hash (salted with the session id). */
    public static String hash(String code, String salt) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update(salt.getBytes(StandardCharsets.UTF_8));
            md.update((byte) 0);
            md.update(code.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(md.digest());
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    /** Compares two hashes in constant time. */
    public static boolean matches(String expectedHash, String code, String salt) {
        if (expectedHash == null || code == null) {
            return false;
        }
        byte[] a = expectedHash.getBytes(StandardCharsets.UTF_8);
        byte[] b = hash(code.trim(), salt).getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(a, b);
    }

    public static boolean isValidPhone(String phone) {
        return phone != null && E164.matcher(phone).matches();
    }
}
