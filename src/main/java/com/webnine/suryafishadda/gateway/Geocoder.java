package com.webnine.suryafishadda.gateway;

import java.util.Optional;

/** V1.2 - turns a GPS point into a written address. Implementations are tried in @Order until one answers. */
public interface Geocoder {
    String name();
    boolean ready();
    /** Blocking call (it runs on a virtual thread); empty when this service has no address. Must not throw. */
    Optional<String> reverse(double lat, double lng, String lang);
}
