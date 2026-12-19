package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

/** V1.2: an admin setting (share message, social handles, auto-close time, public link), key -> value. */
@Entity
@Table(name = "app_setting")
public class AppSetting {
    @Id @Column(name = "setting_key", length = 60) private String key;
    @Column(name = "setting_value", length = 1000) private String value;
    @Column(length = 40) private String updatedBy;
    private java.time.LocalDateTime updatedAt;

    public AppSetting() {}
    public AppSetting(String key, String value, String by, java.time.LocalDateTime at) { this.key = key; this.value = value; this.updatedBy = by; this.updatedAt = at; }
    public String getKey() { return key; }
    public String getValue() { return value; }
    public void setValue(String value) { this.value = value; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }
    public void setUpdatedAt(java.time.LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
