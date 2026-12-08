package in.rentledger.service;

import in.rentledger.dto.BillDtos.BillResponse;
import in.rentledger.dto.BillingDtos.GenerateBillsRequest;
import in.rentledger.dto.BillingDtos.MonthlyPreviewResponse;
import in.rentledger.dto.BillingDtos.MonthlyUnitResponse;
import in.rentledger.dto.BillingDtos.ReadingInput;
import in.rentledger.entity.Bill;
import in.rentledger.entity.BillStatus;
import in.rentledger.entity.MeterReading;
import in.rentledger.repository.BillRepository;
import in.rentledger.repository.MeterReadingRepository;
import in.rentledger.repository.PropertyRepository;
import in.rentledger.repository.TenantRepository;
import in.rentledger.repository.UnitRepository;
import in.rentledger.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class BillingService {
    private static final ZoneId CHENNAI_ZONE = ZoneId.of("Asia/Kolkata");
    private static final BigDecimal ZERO_READING = new BigDecimal("0.000");
    private static final BigDecimal ZERO_MONEY = new BigDecimal("0.00");
    private final PropertyRepository propertyRepository;
    private final UnitRepository unitRepository;
    private final TenantRepository tenantRepository;
    private final MeterReadingRepository meterReadingRepository;
    private final BillRepository billRepository;
    private final PaymentRepository paymentRepository;

    @Transactional(readOnly = true)
    public MonthlyPreviewResponse preview(Long propertyId, YearMonth period) {
        LocalDate billingMonth = firstDay(period);
        var property = propertyRepository.findWithUnitsById(propertyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Property not found"));
        List<MonthlyUnitResponse> units = property.getUnits().stream()
                .sorted(java.util.Comparator.comparing(in.rentledger.entity.Unit::getUnitNumber))
                .map(unit -> {
                    var matchingTenants = tenantRepository.findByUnitAndBillingPeriod(unit.getId(), billingMonth, period.atEndOfMonth());
                    if (matchingTenants.size() > 1) throw new ResponseStatusException(HttpStatus.CONFLICT, unit.getUnitNumber() + " has overlapping tenancy records for " + period + ".");
                    var tenant = matchingTenants.stream().findFirst().orElse(null);
                    var existingBill = billRepository.findByUnit_IdAndBillingMonth(unit.getId(), billingMonth).orElse(null);
                    var priorReading = meterReadingRepository.findTopByUnit_IdAndReadingMonthLessThanOrderByReadingMonthDesc(unit.getId(), billingMonth).orElse(null);
                    BigDecimal previousReading = priorReading == null ? ZERO_READING : priorReading.getCurrentReading();
                    BigDecimal previousDues = existingBill == null ? outstandingPriorDues(unit.getId(), billingMonth) : existingBill.getPreviousDues();
                    return new MonthlyUnitResponse(
                            unit.getId(), unit.getUnitNumber(), tenant == null ? null : tenant.getId(),
                            tenant == null ? null : tenant.getFullName(), tenant == null ? null : tenant.getPhone(),
                            tenant != null, unit.getMonthlyRent(), unit.getWaterMaintenance(), unit.getGeneralMaintenance(),
                            previousReading, existingBill == null ? null : existingBill.getMeterReading().getCurrentReading(),
                            property.getElectricityRate(), previousDues, existingBill == null ? null : toResponse(existingBill));
                }).toList();
        return new MonthlyPreviewResponse(property.getId(), property.getName(), period.toString(), units);
    }

    public List<BillResponse> generate(GenerateBillsRequest request) {
        YearMonth period = YearMonth.parse(request.month());
        validatePeriod(period);
        LocalDate billingMonth = firstDay(period);
        var property = propertyRepository.findWithUnitsById(request.propertyId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Property not found"));
        Set<Long> submitted = new HashSet<>();
        List<BillResponse> output = new ArrayList<>();
        try {
            for (ReadingInput input : request.readings()) {
                if (!submitted.add(input.unitId())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duplicate unit in the readings list.");
                var unit = unitRepository.findById(input.unitId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rental unit not found"));
                if (!unit.getProperty().getId().equals(property.getId())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A submitted unit does not belong to the selected property.");
                var matchingTenants = tenantRepository.findByUnitAndBillingPeriod(unit.getId(), billingMonth, period.atEndOfMonth());
                if (matchingTenants.size() > 1) throw new ResponseStatusException(HttpStatus.CONFLICT, unit.getUnitNumber() + " has overlapping tenancy records for " + period + ".");
                var tenant = matchingTenants.stream().findFirst().orElse(null);
                if (tenant == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, unit.getUnitNumber() + " has no active tenant and cannot be billed.");

                var existing = billRepository.findByUnit_IdAndBillingMonth(unit.getId(), billingMonth).orElse(null);
                if (existing != null) {
                    output.add(toResponse(existing));
                    continue;
                }

                var previousRecord = meterReadingRepository.findTopByUnit_IdAndReadingMonthLessThanOrderByReadingMonthDesc(unit.getId(), billingMonth).orElse(null);
                BigDecimal previous = previousRecord == null ? ZERO_READING : previousRecord.getCurrentReading();
                BigDecimal current = input.currentReading().setScale(3, RoundingMode.HALF_UP);
                if (current.compareTo(previous) < 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, unit.getUnitNumber() + ": current reading cannot be less than the previous reading (" + previous.toPlainString() + ").");
                if (meterReadingRepository.findByUnit_IdAndReadingMonth(unit.getId(), billingMonth).isPresent()) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, unit.getUnitNumber() + " already has a meter reading for " + period + ".");
                }

                List<Bill> priorOpenBills = billRepository.findByRolledForwardFalseAndBillingMonthBeforeAndUnit_IdOrderByBillingMonthAsc(billingMonth, unit.getId());
                BigDecimal previousDues = priorOpenBills.stream().map(Bill::getOutstanding).reduce(ZERO_MONEY, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
                BigDecimal unitsConsumed = current.subtract(previous).setScale(3, RoundingMode.HALF_UP);
                BigDecimal rate = property.getElectricityRate().setScale(4, RoundingMode.HALF_UP);
                BigDecimal electricity = unitsConsumed.multiply(rate).setScale(2, RoundingMode.HALF_UP);
                BigDecimal rent = money(unit.getMonthlyRent());
                BigDecimal water = money(unit.getWaterMaintenance());
                BigDecimal maintenance = money(unit.getGeneralMaintenance());
                BigDecimal total = rent.add(water).add(maintenance).add(electricity).add(previousDues).setScale(2, RoundingMode.HALF_UP);

                for (Bill old : priorOpenBills) {
                    old.setRolledForward(true);
                    old.setStatus(BillStatus.ROLLED_FORWARD);
                }
                if (!priorOpenBills.isEmpty()) billRepository.saveAll(priorOpenBills);

                MeterReading reading = new MeterReading();
                reading.setUnit(unit);
                reading.setReadingMonth(billingMonth);
                reading.setPreviousReading(previous);
                reading.setCurrentReading(current);
                reading.setUnitsConsumed(unitsConsumed);
                reading = meterReadingRepository.save(reading);

                Bill bill = new Bill();
                bill.setUnit(unit);
                bill.setTenant(tenant);
                bill.setMeterReading(reading);
                bill.setBillingMonth(billingMonth);
                bill.setTenantName(tenant.getFullName());
                bill.setTenantPhone(tenant.getPhone());
                bill.setRent(rent);
                bill.setWaterMaintenance(water);
                bill.setGeneralMaintenance(maintenance);
                bill.setElectricityUnits(unitsConsumed);
                bill.setElectricityRate(rate);
                bill.setElectricityCharge(electricity);
                bill.setPreviousDues(previousDues);
                bill.setTotalAmount(total);
                bill.setTotalPaid(ZERO_MONEY);
                bill.setStatus(BillStatus.PENDING);
                bill.setRolledForward(false);
                output.add(toResponse(billRepository.saveAndFlush(bill)));
            }
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A bill or meter reading already exists for one of the submitted units and months.");
        }
        return output;
    }

    @Transactional(readOnly = true)
    public BillResponse toResponse(Bill bill) {
        var meter = bill.getMeterReading();
        var property = bill.getUnit().getProperty();
        var payments = paymentRepository.findByBill_IdOrderByPaymentDateDescIdDesc(bill.getId()).stream()
                .map(payment -> new in.rentledger.dto.BillDtos.PaymentResponse(payment.getId(), bill.getId(), payment.getAmount(), payment.getMode(), payment.getPaymentDate())).toList();
        return new BillResponse(bill.getId(), bill.getUnit().getId(), bill.getUnit().getUnitNumber(), property.getId(), property.getName(),
                bill.getTenant().getId(), bill.getTenantName(), bill.getTenantPhone(), YearMonth.from(bill.getBillingMonth()).toString(),
                bill.getRent(), bill.getWaterMaintenance(), bill.getGeneralMaintenance(), meter.getPreviousReading(), meter.getCurrentReading(),
                bill.getElectricityUnits(), bill.getElectricityRate(), bill.getElectricityCharge(), bill.getPreviousDues(),
                bill.getTotalAmount(), bill.getTotalPaid(), bill.getOutstanding(), bill.getStatus().name(), bill.isRolledForward(), payments);
    }

    private BigDecimal outstandingPriorDues(Long unitId, LocalDate billingMonth) {
        return billRepository.findByRolledForwardFalseAndBillingMonthBeforeAndUnit_IdOrderByBillingMonthAsc(billingMonth, unitId)
                .stream().map(Bill::getOutstanding).reduce(ZERO_MONEY, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private static LocalDate firstDay(YearMonth period) {
        return period.atDay(1);
    }

    private static void validatePeriod(YearMonth period) {
        YearMonth current = YearMonth.now(CHENNAI_ZONE);
        if (period.isAfter(current)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bills cannot be generated for a future month.");
    }
}
