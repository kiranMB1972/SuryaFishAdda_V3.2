package com.webnine.suryafishadda.v6.addressedit;

import java.time.LocalDateTime;

/**
 * V6.0 "No, change it" - pure rules. V5.2 cancelled the booking and went back to the menu; now the customer stays on the address screen,
 * the cursor waits at the end of the address text, and the countdown is paused while they type: each typing signal moves the deadline
 * to at least now + HOLD_SECONDS, never more than MAX_MINUTES after the order was made (so a forgotten screen still cancels).
 */
public interface AddressEditRules {
    int HOLD_SECONDS = 120;
    int MAX_MINUTES = 15;

    static LocalDateTime held(LocalDateTime now, LocalDateTime created, LocalDateTime deadline) {
        LocalDateTime want = now.plusSeconds(HOLD_SECONDS);
        LocalDateTime cap = (created == null ? now : created).plusMinutes(MAX_MINUTES);
        if (want.isAfter(cap)) want = cap;
        return deadline != null && deadline.isAfter(want) ? deadline : want;
    }
}
