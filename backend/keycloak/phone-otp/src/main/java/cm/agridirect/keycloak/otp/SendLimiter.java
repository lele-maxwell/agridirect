package cm.agridirect.keycloak.otp;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

/**
 * Limits how many codes can be sent, so the sender cannot be used to flood a phone or to run up
 * the SMS bill: at most 3 per phone in 15 minutes, 10 per IP address in an hour, and at least 30
 * seconds between two codes to the same phone. Both channels (SMS now, WhatsApp later) count
 * together.
 *
 * <p>The counts live in this Keycloak's memory. That is right for one Keycloak (our setup); they
 * restart from zero when it restarts, and two Keycloaks would each count on their own.
 */
public final class SendLimiter {

    public enum Result { OK, TOO_SOON, PHONE_LIMIT, IP_LIMIT }

    static final int PER_PHONE = 3;
    static final long PHONE_WINDOW = 15 * 60;
    static final int PER_IP = 10;
    static final long IP_WINDOW = 60 * 60;
    static final long MIN_GAP = 30;
    /** Most keys kept at once, so a flood of random numbers cannot fill the memory. */
    static final int MAX_KEYS = 50_000;

    private final Map<String, Deque<Long>> phones = new HashMap<>();
    private final Map<String, Deque<Long>> ips = new HashMap<>();

    /** The limiter of this Keycloak. */
    public static final SendLimiter SHARED = new SendLimiter();

    /** Asks to send one code. When the answer is OK the send is counted. Times are in seconds. */
    public synchronized Result tryAcquire(String phone, String ip, long now) {
        Deque<Long> byPhone = recent(phones, phone, PHONE_WINDOW, now);
        Deque<Long> byIp = recent(ips, ip == null ? "?" : ip, IP_WINDOW, now);
        if (!byPhone.isEmpty() && now - byPhone.peekLast() < MIN_GAP) {
            return Result.TOO_SOON;
        }
        if (byPhone.size() >= PER_PHONE) {
            return Result.PHONE_LIMIT;
        }
        if (byIp.size() >= PER_IP) {
            return Result.IP_LIMIT;
        }
        byPhone.addLast(now);
        byIp.addLast(now);
        return Result.OK;
    }

    private static Deque<Long> recent(Map<String, Deque<Long>> map, String key, long window, long now) {
        if (map.size() >= MAX_KEYS && !map.containsKey(key)) {
            map.values().removeIf(d -> d.isEmpty() || now - d.peekLast() >= window);
        }
        Deque<Long> times = map.computeIfAbsent(key, k -> new ArrayDeque<>());
        while (!times.isEmpty() && now - times.peekFirst() >= window) {
            times.removeFirst();
        }
        return times;
    }
}
