package com.webnine.suryafishadda.web;

import com.webnine.suryafishadda.domain.*;
import com.webnine.suryafishadda.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

/** Counter (orders at the hotel), Kitchen and Delivery screens - all under the hotel admin login. */
@RestController
@RequestMapping("/api")
public class StaffController {
    public record CounterOrder(List<Dto.OrderLine> items, String phone, String customerName, PaymentMethod payment, String lang) {}
    public record StatusChange(BookingStatus status) {}
    public record PaidChange(PaymentMethod method) {}

    private final BookingService bookings;
    private final Clock clock;

    public StaffController(BookingService bookings, Clock clock) { this.bookings = bookings; this.clock = clock; }

    @PostMapping("/staff/orders")
    public Dto.BookingView counterOrder(@RequestBody CounterOrder r, HttpServletRequest req) {
        AuthService.Session s = session(req);
        String phone = null;
        if (r.phone() != null && !r.phone().isBlank()) {
            phone = BusinessRules.normaliseIndianMobile(r.phone());
            if (phone == null) throw ApiException.bad("BAD_PHONE", "Mobile number is optional, but if given it must be 10 digits");
        }
        return bookings.create(new BookingService.Draft(OrderMode.AT_HOTEL, r.items(), phone, r.customerName(), r.lang(),
                null, null, null, null, null, r.payment() == null ? PaymentMethod.CASH : r.payment(), s.username(), false));
    }

    @GetMapping("/staff/bookings")
    public List<Dto.BookingView> day(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return bookings.forDay(date != null ? date : BusinessRules.nowIndia(clock).toLocalDate());
    }

    @PostMapping("/staff/bookings/{date}/{token}/status")
    public Dto.BookingView staffStatus(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, @PathVariable int token,
                                       @RequestBody StatusChange r, HttpServletRequest req) {
        return bookings.changeStatus(date, token, r.status(), session(req).role());
    }

    @PostMapping("/staff/bookings/{date}/{token}/paid")
    public Dto.BookingView paid(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, @PathVariable int token,
                                @RequestBody(required = false) PaidChange r) {
        return bookings.markPaid(date, token, r == null ? null : r.method());
    }

    @GetMapping("/delivery/bookings")
    public List<Dto.BookingView> deliveries() { return bookings.deliveriesToday(); }

    @PostMapping("/delivery/bookings/{date}/{token}/status")
    public Dto.BookingView deliveryStatus(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, @PathVariable int token,
                                          @RequestBody StatusChange r, HttpServletRequest req) {
        return bookings.changeStatus(date, token, r.status(), session(req).role());
    }

    static AuthService.Session session(HttpServletRequest req) { return (AuthService.Session) req.getAttribute(AuthInterceptor.SESSION); }
}
