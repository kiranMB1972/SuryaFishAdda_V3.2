package com.webnine.suryafishadda.gateway;

/** V1.2 - sends one text message. Implementations are tried in @Order: the first one that is ready is used. */
public interface SmsGateway {
    String name();
    boolean ready();
    /** Blocking call (it runs on a virtual thread). Throws when the message could not be sent. */
    void send(String to, String text) throws Exception;
}
