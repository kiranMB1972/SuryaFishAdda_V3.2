package com.webnine.suryafishadda.service;

import org.springframework.http.HttpStatus;

/**
 * A known, explainable problem. "code" is translated by the front end into the customer's language
 * (CLOSED, OTP_WRONG, OUT_OF_AREA ...); "message" is the English text for logs and staff screens.
 */
public class ApiException extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus status() { return status; }
    public String code() { return code; }

    public static ApiException bad(String code, String msg) { return new ApiException(HttpStatus.BAD_REQUEST, code, msg); }
    public static ApiException notFound(String code, String msg) { return new ApiException(HttpStatus.NOT_FOUND, code, msg); }
}
