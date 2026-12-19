package com.webnine.suryafishadda.web;

import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.Map;

/** Every error goes back as {code, message}; the page shows it in the top-right error panel. */
@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, String>> api(ApiException e) {
        ProcessLog.warn(ProcessLog.JAVA, "api.refused", e.code() + " (" + e.status().value() + ")");     // V2.2: a refused request is a warning, not a failure
        return ResponseEntity.status(e.status()).body(Map.of("code", e.code(), "message", e.getMessage()));
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, String>> bad(Exception e) {
        ProcessLog.warn(ProcessLog.JAVA, "api.bad-request", e.getClass().getSimpleName());                // V2.2
        return ResponseEntity.badRequest().body(Map.of("code", "BAD_REQUEST", "message", "Some details are missing or not valid"));
    }

    /** V2.2: a page or file that does not exist is a 404 and a warning - not a 500 "exception". */
    @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
    public ResponseEntity<Map<String, String>> missing(org.springframework.web.servlet.resource.NoResourceFoundException e) {
        ProcessLog.warn(ProcessLog.WEB, "static.missing", String.valueOf(e.getResourcePath()));
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("code", "NOT_FOUND", "message", "Not found"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> other(Exception e) {
        log.error("Unexpected error", e);
        ProcessLog.exception(ProcessLog.JAVA, "request", e);                                              // V2.2: also in Run Anomolies/Exceptions.log with its stack trace
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("code", "SERVER_ERROR", "message", "Something went wrong on the server - please try again"));
    }
}
