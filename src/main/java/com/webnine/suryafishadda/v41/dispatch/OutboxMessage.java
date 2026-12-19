package com.webnine.suryafishadda.v41.dispatch;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/** One message waiting to leave (table dispatch_outbox). Lives in the database, so a restart loses nothing. */
@Entity
@Table(name = "dispatch_outbox", indexes = {@Index(name = "ix_outbox_due", columnList = "status,next_attempt_at"), @Index(name = "ux_outbox_key", columnList = "dedupe_key", unique = true)})
public class OutboxMessage {
    @Id @Column(length = 36) private String id;
    @Column(name = "dedupe_key", length = 80, nullable = false) private String dedupeKey;
    @Column(length = 8, nullable = false) private String grp;            // PHONE | EMAIL
    @Column(length = 40) private String kind;
    @Column(length = 120) private String target;                          // phone number or e-mail address
    @Column(length = 160) private String subject;
    @Column(length = 1000, nullable = false) private String body;
    @Column(length = 10, nullable = false) private String status = DispatchRules.QUEUED;
    @Column(length = 30) private String channel;                         // channel that finally sent it
    private int attempts;
    @Column(name = "next_attempt_at", nullable = false) private LocalDateTime nextAttemptAt;
    @Column(length = 300) private String lastError;
    @Column(nullable = false) private LocalDateTime createdAt;
    private LocalDateTime sentAt;

    protected OutboxMessage() { }
    public OutboxMessage(String id, String dedupeKey, String grp, String kind, String target, String subject, String body, LocalDateTime now) {
        this.id = id; this.dedupeKey = dedupeKey; this.grp = grp; this.kind = kind; this.target = target; this.subject = subject; this.body = body;
        this.createdAt = now; this.nextAttemptAt = now;
    }
    public String getId() { return id; }
    public String getDedupeKey() { return dedupeKey; }
    public String getGrp() { return grp; }
    public String getKind() { return kind; }
    public String getTarget() { return target; }
    public String getSubject() { return subject; }
    public String getBody() { return body; }
    public String getStatus() { return status; }
    public void setStatus(String s) { this.status = s; }
    public String getChannel() { return channel; }
    public void setChannel(String c) { this.channel = c; }
    public int getAttempts() { return attempts; }
    public void setAttempts(int a) { this.attempts = a; }
    public LocalDateTime getNextAttemptAt() { return nextAttemptAt; }
    public void setNextAttemptAt(LocalDateTime t) { this.nextAttemptAt = t; }
    public String getLastError() { return lastError; }
    public void setLastError(String e) { this.lastError = e == null ? null : (e.length() > 290 ? e.substring(0, 290) : e); }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getSentAt() { return sentAt; }
    public void setSentAt(LocalDateTime t) { this.sentAt = t; }
}
