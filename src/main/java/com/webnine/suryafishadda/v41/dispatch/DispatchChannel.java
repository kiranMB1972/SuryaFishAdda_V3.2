package com.webnine.suryafishadda.v41.dispatch;

/** One way out for a message. Blocking; throws when the provider did not accept it. A channel that is not configured says ready() == false and is skipped. */
public interface DispatchChannel {
    String name();
    /** PHONE (needs a mobile number) or EMAIL (needs an address). */
    String group();
    boolean ready();
    void send(String to, String subject, String body) throws Exception;
}
