package com.webnine.suryafishadda.config;

import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.io.File;

/**
 * Cloud or offline:
 *  - AIVEN_JDBC_URL set  -> Aiven MySQL with AIVEN_USER / AIVEN_PASSWORD;
 *  - not set             -> H2 file database in .\data (works with no internet at all).
 * The offline database never receives the Aiven login.
 */
@Configuration
public class DataSourceConfig {
    private static final Logger log = LoggerFactory.getLogger(DataSourceConfig.class);

    @Bean
    public DataSource dataSource(FishAddaProperties props) {
        FishAddaProperties.Db db = props.db();
        HikariDataSource ds = new HikariDataSource();
        ds.setPoolName("fishadda");
        ds.setMaximumPoolSize(8);
        ds.setConnectionTimeout(10_000);
        // V7.1: the address is read the forgiving way (host name only + AIVEN_PORT, mysql://, quotes ...); one that cannot be read must not stop the app from starting
        com.webnine.suryafishadda.tools.AivenUrlRules.Result aiven = db.cloud()
                ? com.webnine.suryafishadda.tools.AivenUrlRules.normalize(db.aivenUrl(), System.getenv("AIVEN_PORT"), System.getenv("AIVEN_DB")) : null;
        if (aiven != null && !aiven.ok()) log.error("Database: AIVEN_JDBC_URL cannot be used - {} The app starts OFFLINE on its local database until it is corrected (run Build_all.bat for the steps).", aiven.problem());
        if (aiven != null && aiven.ok()) {
            ds.setJdbcUrl(aiven.url());
            ds.setUsername(db.aivenUser());
            ds.setPassword(db.aivenPassword());
            // V8.2: a cloud query that never answers must fail (and be logged) instead of freezing the start-up for ever (Render: "no open ports detected")
            ds.addDataSourceProperty("connectTimeout", "15000");
            ds.addDataSourceProperty("socketTimeout", "90000");
            log.info("Database: Aiven MySQL (cloud)");
        } else {
            new File("data").mkdirs();
            ds.setJdbcUrl(db.offlineUrl());
            ds.setUsername("sa");
            ds.setPassword("");
            log.info("Database: offline H2 file .\\data\\suryafishadda (set AIVEN_JDBC_URL to use Aiven MySQL)");
        }
        return ds;
    }
}
