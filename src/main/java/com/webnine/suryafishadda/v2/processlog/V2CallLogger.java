package com.webnine.suryafishadda.v2.processlog;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Logs EVERY call of the V2.0 microservices (/api/v2/**): which service, how long, what status. Its own interceptor and its own
 * WebMvcConfigurer - the V1.x WebConfig is not touched. Query strings are never logged (they could carry a token).
 */
@Configuration
public class V2CallLogger implements WebMvcConfigurer, HandlerInterceptor {
    private static final String START = "fishadda.v2.start";

    @Override public void addInterceptors(InterceptorRegistry registry) { registry.addInterceptor(this).addPathPatterns("/api/v2/**"); }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) { req.setAttribute(START, System.nanoTime()); return true; }

    @Override
    public void afterCompletion(HttpServletRequest req, HttpServletResponse res, Object handler, Exception ex) {
        Object t = req.getAttribute(START);
        long ms = t instanceof Long l ? (System.nanoTime() - l) / 1_000_000 : -1;
        String service = V2CallRules.serviceOf(req.getRequestURI());
        int status = res.getStatus();
        ProcessLog.record(ProcessLog.JAVA, V2CallRules.levelFor(status, ex != null, ms), "v2." + service, req.getMethod() + " " + req.getRequestURI() + " -> " + status + (ex != null ? " " + ex.getClass().getSimpleName() : ""), ms);
        ProcessLog.count("v2." + service);
    }
}
