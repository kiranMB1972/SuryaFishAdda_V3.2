package com.webnine.suryafishadda.v41.dispatch;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** The safety-net SQL must run twice without error (IF NOT EXISTS) and give usable tables. */
class DispatchSchemaTest {
    private static final Logger log = LoggerFactory.getLogger(DispatchSchemaTest.class);

    @Test void createsTheTablesAndIsRepeatable() {
        JdbcTemplate j = new JdbcTemplate(new DriverManagerDataSource("jdbc:h2:mem:schematest;DB_CLOSE_DELAY=-1", "sa", ""));
        DispatchSchema s = new DispatchSchema(j);
        s.ensure(); s.ensure();
        j.update("insert into dispatch_outbox (id,dedupe_key,grp,body,status,attempts,next_attempt_at,created_at) values ('1','k','PHONE','x','QUEUED',0,now(),now())");
        j.update("insert into booking_retest (customer_key,business_date,token_no,state) values ('c',current_date,1,'NONE')");
        assertEquals(1, j.queryForObject("select count(*) from dispatch_outbox", Integer.class));
        log.info("safety-net tables ok");
    }
}
