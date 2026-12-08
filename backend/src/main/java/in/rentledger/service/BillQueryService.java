package in.rentledger.service;

import in.rentledger.dto.BillDtos.BillResponse;
import in.rentledger.dto.ReportDtos.MonthlyReportResponse;
import in.rentledger.repository.BillRepository;
import in.rentledger.repository.PaymentRepository;
import in.rentledger.repository.PropertyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BillQueryService {
    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private final BillRepository billRepository;
    private final PropertyRepository propertyRepository;
    private final PaymentRepository paymentRepository;
    private final BillingService billingService;

    public List<BillResponse> list(Long unitId, Long tenantId) {
        if (unitId != null && tenantId != null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Filter by either unitId or tenantId, not both.");
        List<in.rentledger.entity.Bill> bills = unitId != null ? billRepository.findByUnit_IdOrderByBillingMonthDesc(unitId)
                : tenantId != null ? billRepository.findByTenant_IdOrderByBillingMonthDesc(tenantId)
                : billRepository.findAll().stream().sorted((a, b) -> b.getBillingMonth().compareTo(a.getBillingMonth())).toList();
        return bills.stream().map(billingService::toResponse).toList();
    }

    public BillResponse get(Long id) {
        var bill = billRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));
        return billingService.toResponse(bill);
    }

    public MonthlyReportResponse report(Long propertyId, YearMonth period) {
        LocalDate month = period.atDay(1);
        if (propertyId == null) {
            var bills = billRepository.findByBillingMonthOrderByUnit_UnitNumberAsc(month).stream().filter(bill -> !bill.isRolledForward()).toList();
            return summarize(period, "All properties", bills);
        }
        var property = propertyRepository.findById(propertyId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Property not found"));
        var bills = billRepository.findByBillingMonthAndUnit_Property_IdOrderByUnit_UnitNumberAsc(month, propertyId).stream().filter(bill -> !bill.isRolledForward()).toList();
        return summarize(period, property.getName(), bills);
    }

    private MonthlyReportResponse summarize(YearMonth period, String propertyName, List<in.rentledger.entity.Bill> source) {
        List<BillResponse> bills = source.stream().map(billingService::toResponse).toList();
        BigDecimal expected = source.stream().map(bill -> bill.getTotalAmount()).reduce(ZERO, BigDecimal::add);
        BigDecimal paid = source.stream().map(bill -> bill.getTotalPaid()).reduce(ZERO, BigDecimal::add);
        BigDecimal outstanding = source.stream().map(bill -> bill.getOutstanding()).reduce(ZERO, BigDecimal::add);
        return new MonthlyReportResponse(period.toString(), propertyName, expected, paid, outstanding, bills);
    }
}
