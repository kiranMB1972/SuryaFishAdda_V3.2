package com.webnine.suryafishadda.v4.bill;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.Booking;
import com.webnine.suryafishadda.repo.BookingRepository;
import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.service.BusinessRules;
import com.webnine.suryafishadda.service.Dto;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import com.webnine.suryafishadda.v4.retest.RetestRules;
import com.webnine.suryafishadda.v4.retest.RetestService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/** V4.0 microservice: the bill PDF of a PAID booking and the SMS with its link. Hooked into the notify route by one line (NotificationService). */
@Service
public class BillService {
    private final BookingRepository bookings;
    private final RetestService retest;
    private final com.webnine.suryafishadda.service.SmsService sms;
    private final FishAddaProperties props;
    private final String publicUrl;

    public BillService(BookingRepository bookings, RetestService retest, com.webnine.suryafishadda.service.SmsService sms, FishAddaProperties props,
                       @Value("${fishadda.public-url:}") String publicUrl) {
        this.bookings = bookings; this.retest = retest; this.sms = sms; this.props = props;
        this.publicUrl = BillRules.cleanBase(publicUrl);
    }

    /** The PDF; only a PAID booking has a bill. */
    @Transactional(readOnly = true)
    public byte[] pdf(String key) {
        Booking b = bookings.findByCustomerKey(key).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
        if (!b.isPaid()) throw new ApiException(org.springframework.http.HttpStatus.CONFLICT, "NOT_PAID", "The bill is made once the payment is confirmed");
        BigDecimal test = retest.confirmedAmount(key);
        BigDecimal grand = b.getGrandTotal();
        BigDecimal net = grand.subtract(test).max(BigDecimal.ZERO);
        List<BillPdf.Row> rows = b.getItems().stream()
                .map(i -> new BillPdf.Row(i.getQty() + " x " + i.getNameEn(), BillPdf.money(i.getLineTotal()))).toList();
        String how = b.getPaymentMethod() == null ? "" : b.getPaymentMethod().name();
        return BillPdf.render(new BillPdf.Bill(props.name(), "Kollegala, Chamarajanagara District, Karnataka", b.getTokenNo(),
                BusinessRules.format(b.getBookedAt()), "PAID", how, rows, b.getItemsTotal(), b.getDeliveryCharge(), grand, test, net, true));
    }

    /** From the Camel notify route. Never throws. A bill link SMS follows every "paid" event. */
    public void onEvent(Dto.Event ev) {
        try {
            if (ev == null || !(ev.data() instanceof Dto.BookingView b)) return;
            if (!("booking-paid".equals(ev.type()) || "payment-confirmed".equals(ev.type()))) return;
            if (publicUrl.isEmpty()) {
                ProcessLog.info(ProcessLog.JAVA, "bill.link", "token " + b.tokenNo() + " paid - no public address set (FISHADDA_PUBLIC_URL / Render), SMS without bill link");
                return;
            }
            sms.send(b.phone(), BillRules.billSms(props.name(), b.tokenNo(), publicUrl, b.customerKey()));
            ProcessLog.info(ProcessLog.JAVA, "bill.sms", "token " + b.tokenNo());
        } catch (RuntimeException e) {
            ProcessLog.warn(ProcessLog.JAVA, "bill.sms", "not sent: " + e.getMessage());
        }
    }
}
