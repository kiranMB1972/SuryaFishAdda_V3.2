package com.webnine.suryafishadda.domain;

/** An online order before it gets a token: waits for the customer to confirm the delivery address. */
public enum PendingState { AWAITING_ADDRESS, CONFIRMED, CANCELLED_NO_RESPONSE, CANCELLED_BY_CUSTOMER }
