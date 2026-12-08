package in.rentledger.service;

import in.rentledger.dto.BillDtos.BillResponse;
import in.rentledger.dto.BillDtos.PaymentRequest;
import in.rentledger.entity.BillStatus;
import in.rentledger.entity.Payment;
import in.rentledger.repository.BillRepository;
import in.rentledger.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentService {
    private static final ZoneId CHENNAI_ZONE = ZoneId.of("Asia/Kolkata");
    private final BillRepository billRepository;
    private final PaymentRepository paymentRepository;
    private final BillingService billingService;

    public BillResponse record(PaymentRequest request) {
        var bill = billRepository.findByIdForUpdate(request.billId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));
        if (bill.isRolledForward()) throw new ResponseStatusException(HttpStatus.CONFLICT, "This bill has been carried forward. Record payment against the current bill.");
        if (request.paymentDate().isAfter(LocalDate.now(CHENNAI_ZONE))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment date cannot be in the future.");
        BigDecimal due = bill.getOutstanding();
        BigDecimal amount = request.amount().setScale(2, RoundingMode.HALF_UP);
        if (amount.compareTo(BigDecimal.ZERO) <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment amount must be greater than zero.");
        if (amount.compareTo(due) > 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment cannot exceed the outstanding balance of " + due.toPlainString() + ".");

        Payment payment = new Payment();
        payment.setBill(bill);
        payment.setAmount(amount);
        payment.setMode(request.mode());
        payment.setPaymentDate(request.paymentDate());
        paymentRepository.save(payment);

        BigDecimal newPaid = bill.getTotalPaid().add(amount).setScale(2, RoundingMode.HALF_UP);
        bill.setTotalPaid(newPaid);
        bill.setStatus(newPaid.compareTo(bill.getTotalAmount()) >= 0 ? BillStatus.PAID : BillStatus.PARTIAL);
        billRepository.save(bill);
        return billingService.toResponse(bill);
    }
}
