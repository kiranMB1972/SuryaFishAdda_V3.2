package com.webnine.suryafishadda.v41.dispatch;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

/**
 * V4.1 Spring AI tool calling: methods an AI agent may call (AI is OFF by default - fishadda.ai.mode=none). They only READ or ASK;
 * anything that changes delivery is applied by the hotel admin through DispatchService.apply (approval stays human).
 */
@Component
public class DispatchTools {
    private final DispatchService svc;
    public DispatchTools(DispatchService svc) { this.svc = svc; }

    @Tool(description = "Delivery status of customer SMS / e-mail: counts of queued, retrying, sent and failed messages and which channels are ready")
    public String dispatchStatus() { return String.valueOf(svc.status().get("counts")) + " ready=" + svc.status().get("ready"); }

    @Tool(description = "Suggestions for the hotel admin to approve (move a failing channel down, resend failed messages)")
    public String dispatchAdvice() { return String.valueOf(svc.advice()); }
}
