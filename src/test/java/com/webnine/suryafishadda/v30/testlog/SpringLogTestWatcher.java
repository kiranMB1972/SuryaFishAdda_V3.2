package com.webnine.suryafishadda.v30.testlog;

import org.junit.jupiter.api.extension.AfterTestExecutionCallback;
import org.junit.jupiter.api.extension.BeforeTestExecutionCallback;
import org.junit.jupiter.api.extension.ExtensionContext;
import org.junit.jupiter.api.extension.TestWatcher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Optional;

/**
 * V3.0: every JUnit test writes its start, result and time through the SPRING logger (SLF4J / Logback - the same logging system as the app).
 * Owner, Dec 11 2026: "Update the JUnit test cases with Spring logger updated too."
 * Switched on for ALL tests at once (old and new) by auto-detection: src/test/resources/junit-platform.properties +
 * META-INF/services/org.junit.jupiter.api.extension.Extension. No test class had to change.
 * Lines look like:  TEST PASS  RadioDialRulesTest.worldHasEveryLanguage (3 ms)  /  TEST FAIL ... - reason
 */
public class SpringLogTestWatcher implements BeforeTestExecutionCallback, AfterTestExecutionCallback, TestWatcher {
    private static final Logger LOG = LoggerFactory.getLogger("fishadda.junit");
    private static final ExtensionContext.Namespace NS = ExtensionContext.Namespace.create(SpringLogTestWatcher.class);

    private static String name(ExtensionContext c) { return c.getRequiredTestClass().getSimpleName() + "." + c.getRequiredTestMethod().getName(); }

    @Override public void beforeTestExecution(ExtensionContext c) {
        c.getStore(NS).put("t0", System.nanoTime());
        LOG.debug("TEST START {}", name(c));
    }

    @Override public void afterTestExecution(ExtensionContext c) {
        Long t0 = c.getStore(NS).remove("t0", Long.class);
        c.getStore(NS).put("ms", t0 == null ? -1L : (System.nanoTime() - t0) / 1_000_000);
    }

    private static long ms(ExtensionContext c) { Long m = c.getStore(NS).get("ms", Long.class); return m == null ? -1 : m; }

    @Override public void testSuccessful(ExtensionContext c) { LOG.info("TEST PASS  {} ({} ms)", name(c), ms(c)); }

    @Override public void testFailed(ExtensionContext c, Throwable cause) { LOG.error("TEST FAIL  {} ({} ms) - {}", name(c), ms(c), cause == null ? "" : cause.getMessage()); }

    @Override public void testAborted(ExtensionContext c, Throwable cause) { LOG.warn("TEST SKIP  {} - {}", name(c), cause == null ? "" : cause.getMessage()); }

    @Override public void testDisabled(ExtensionContext c, Optional<String> reason) { LOG.info("TEST OFF   {} - {}", c.getDisplayName(), reason.orElse("")); }
}
