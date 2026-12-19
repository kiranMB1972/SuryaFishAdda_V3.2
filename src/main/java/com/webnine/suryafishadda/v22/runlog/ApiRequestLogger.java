package com.webnine.suryafishadda.v22.runlog;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import com.webnine.suryafishadda.v2.processlog.V2CallRules;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * V2.2: logs every OTHER request too. V2.0 already logs /api/v2/**; this adds the V1.x services (/api/customer, /api/admin, /api/menu, /api/welcome,
 * /api/voice ...) and the pages themselves - every HTML, JS and CSS file the browser fetches (action "static.js" / "static.css" / "static.html" ...).
 * A successful change (POST / PUT / PATCH / DELETE) is logged as "update.<area>", which also lands in Run Anomolies/Updates.log.
 * Query strings are never logged (they can hold a token). Its own WebMvcConfigurer: the V1.x WebConfig is not touched.
 */
@Configuration
public class ApiRequestLogger implements WebMvcConfigurer, HandlerInterceptor {
    private static final String START = "fishadda.v22.start";

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/**")
                .excludePathPatterns("/api/v2/**", "/api/v6/tabs/**", "/api/v22/clientlog", "/api/stream", "/api/admin/process-log", "/error");
    }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) { req.setAttribute(START, System.nanoTime()); return true; }

    @Override
    public void afterCompletion(HttpServletRequest req, HttpServletResponse res, Object handler, Exception ex) {
        try {
            Object t = req.getAttribute(START);
            long ms = t instanceof Long l ? (System.nanoTime() - l) / 1_000_000 : -1;
            String path = req.getRequestURI() == null ? "" : req.getRequestURI();
            int status = res.getStatus();
            String level = V2CallRules.levelFor(status, ex != null, ms);
            String action = RunLogRules.actionFor(req.getMethod(), path, status, ex != null);
            String detail = req.getMethod() + " " + path + " -> " + status + (ex != null ? " " + ex.getClass().getSimpleName() : "");
            ProcessLog.record(RunLogRules.sourceFor(path), level, action, detail, ms);
            ProcessLog.count(action);
        } catch (RuntimeException ignored) { /* logging must never stop a request */ }
    }
}
