package in.rentledger.dto;

import in.rentledger.entity.PaymentMode;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class BillDtos {
    private BillDtos() {}

    public record PaymentRequest(
            @NotNull Long billId,
            @NotNull @DecimalMin(value = "0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
            @NotNull PaymentMode mode,
            @NotNull LocalDate paymentDate) {}

    public record PaymentResponse(Long id, Long billId, BigDecimal amount, PaymentMode mode, LocalDate paymentDate) {}

    public record BillResponse(Long id, Long unitId, String unitNumber, Long propertyId, String propertyName,
                               Long tenantId, String tenantName, String tenantPhone, String billingMonth,
                               BigDecimal rent, BigDecimal waterMaintenance, BigDecimal generalMaintenance,
                               BigDecimal meterPrevious, BigDecimal meterCurrent, BigDecimal electricityUnits,
                               BigDecimal electricityRate, BigDecimal electricityCharge, BigDecimal previousDues,
                               BigDecimal totalAmount, BigDecimal totalPaid, BigDecimal outstanding,
                               String status, boolean rolledForward, List<PaymentResponse> payments) {}
}
