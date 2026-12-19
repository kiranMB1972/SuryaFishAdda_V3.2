package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

/** One fish dish. Names: "shown name|other spoken name|..." per language. */
@Entity
@Table(name = "menu_item")
public class MenuItem {
    @Id
    @Column(length = 40)
    private String code;
    private int sortOrder;
    @Column(precision = 10, scale = 2, nullable = false)
    private BigDecimal price;
    @Column(precision = 10, scale = 2, nullable = false)
    private BigDecimal cost;            // cost to the hotel per plate - used by the profit / loss report
    private boolean available = true;
    @Column(length = 600) private String nameKn;
    @Column(length = 600) private String nameTa;
    @Column(length = 600) private String nameTe;
    @Column(length = 600) private String nameMl;
    @Column(length = 600) private String nameUr;
    @Column(length = 600) private String nameAr;
    @Column(length = 600) private String nameFa;
    @Column(length = 600) private String nameEn;
    @Column(length = 600) private String nameEs;      // V1.2 Spanish
    @Column(length = 600) private String nameFr;      // V1.2 French
    @Column(length = 600) private String nameHi;      // V1.3 Hindi

    public Map<String, String> getNames() {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("kn", nameKn); m.put("ta", nameTa); m.put("te", nameTe); m.put("ml", nameMl);
        m.put("ur", nameUr); m.put("ar", nameAr); m.put("fa", nameFa); m.put("en", nameEn);
        m.put("es", nameEs); m.put("fr", nameFr); m.put("hi", nameHi);
        m.putAll(com.webnine.suryafishadda.v24.intlmore.MoreLanguages.dishNames(code));   // V2.4: Italian / Portuguese names (no new columns)
        m.put("tcy", nameKn); m.put("kok", nameKn); m.put("sa", nameHi);       // V1.3 Tulu and Konkani use the Kannada names, Sanskrit the Hindi (Devanagari) names
        return m;
    }

    public void setNames(Map<String, String> m) {
        if (m == null) return;
        if (m.containsKey("kn")) nameKn = m.get("kn");
        if (m.containsKey("ta")) nameTa = m.get("ta");
        if (m.containsKey("te")) nameTe = m.get("te");
        if (m.containsKey("ml")) nameMl = m.get("ml");
        if (m.containsKey("ur")) nameUr = m.get("ur");
        if (m.containsKey("ar")) nameAr = m.get("ar");
        if (m.containsKey("fa")) nameFa = m.get("fa");
        if (m.containsKey("en")) nameEn = m.get("en");
        if (m.containsKey("es")) nameEs = m.get("es");
        if (m.containsKey("fr")) nameFr = m.get("fr");
        if (m.containsKey("hi")) nameHi = m.get("hi");
    }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getCost() { return cost; }
    public void setCost(BigDecimal cost) { this.cost = cost; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
}
