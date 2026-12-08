package in.rentledger.service;

import in.rentledger.dto.ReportDtos.DashboardResponse;
import in.rentledger.dto.ReportDtos.UnitStatusResponse;
import in.rentledger.entity.BillStatus;
import in.rentledger.repository.BillRepository;
import in.rentledger.repository.PropertyRepository;
import in.rentledger.repository.TenantRepository;
import in.rentledger.repository.UnitRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {
    private static final ZoneId CHENNAI_ZONE = ZoneId.of("Asia/Kolkata");
    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private final PropertyRepository propertyRepository;
    private final UnitRepository unitRepository;
    private final TenantRepository tenantRepository;
    private final BillRepository billRepository;

    public DashboardResponse get(YearMonth period) {
        LocalDate start = period.atDay(1);
        LocalDate end = period.plusMonths(1).atDay(1);
        var bills = billRepository.findByBillingMonthOrderByUnit_UnitNumberAsc(start).stream().filter(bill -> !bill.isRolledForward()).toList();
        BigDecimal expected = bills.stream().map(bill -> bill.getTotalAmount()).reduce(ZERO, BigDecimal::add);
        BigDecimal collected = billRepository.sumPaymentsBetween(start, end);
        if (collected == null) collected = ZERO;
        BigDecimal pending = billRepository.findByRolledForwardFalseOrderByBillingMonthAsc().stream()
                .map(bill -> bill.getOutstanding()).reduce(ZERO, BigDecimal::add);
        List<UnitStatusResponse> units = propertyRepository.findAllByOrderByIdAsc().stream().flatMap(property -> property.getUnits().stream().map(unit -> {
            var tenant = tenantRepository.findFirstByUnit_IdAndVacateDateIsNullOrderByMoveInDateDesc(unit.getId()).orElse(null);
            var bill = bills.stream().filter(item -> item.getUnit().getId().equals(unit.getId())).findFirst().orElse(null);
            String status = tenant == null ? "VACANT" : bill == null ? "NOT_BILLED" : bill.getStatus().name();
            return new UnitStatusResponse(unit.getId(), unit.getUnitNumber(), property.getName(), tenant == null ? null : tenant.getFullName(),
                    bill == null ? null : bill.getTotalAmount(), bill == null ? null : bill.getTotalPaid(), bill == null ? null : bill.getOutstanding(), status);
        })).toList();
        int occupied = (int) tenantRepository.findAllByOrderByMoveInDateDesc().stream().filter(item -> item.getVacateDate() == null).count();
        return new DashboardResponse(period.toString(), expected.setScale(2), collected.setScale(2), pending.setScale(2), occupied,
                (int) unitRepository.count(), (int) bills.stream().filter(bill -> bill.getStatus() == BillStatus.PAID).count(),
                (int) bills.stream().filter(bill -> bill.getStatus() == BillStatus.PARTIAL).count(),
                (int) units.stream().filter(unit -> "PENDING".equals(unit.status()) || "NOT_BILLED".equals(unit.status())).count(), units);
    }

    public static YearMonth currentMonth() {
        return YearMonth.now(CHENNAI_ZONE);
    }
}
