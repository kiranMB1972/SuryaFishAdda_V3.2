package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

/** V1.2: one line of the welcome speech of one language, as the admin wrote it (no rows = the default welcome). */
@Entity
@Table(name = "welcome_line", uniqueConstraints = @UniqueConstraint(name = "uk_welcome_lang_line", columnNames = {"lang", "line_no"}))
public class WelcomeLine {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 5, nullable = false) private String lang;
    @Column(name = "line_no", nullable = false) private int lineNo;
    @Column(length = 300, nullable = false) private String text;
    @Column(length = 40) private String updatedBy;
    private java.time.LocalDateTime updatedAt;

    public WelcomeLine() {}
    public WelcomeLine(String lang, int lineNo, String text, String updatedBy, java.time.LocalDateTime at) {
        this.lang = lang; this.lineNo = lineNo; this.text = text; this.updatedBy = updatedBy; this.updatedAt = at;
    }
    public Long getId() { return id; }
    public String getLang() { return lang; }
    public int getLineNo() { return lineNo; }
    public String getText() { return text; }
    public String getUpdatedBy() { return updatedBy; }
    public java.time.LocalDateTime getUpdatedAt() { return updatedAt; }
}
