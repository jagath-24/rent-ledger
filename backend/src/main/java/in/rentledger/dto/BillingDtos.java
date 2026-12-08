package in.rentledger.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.util.List;

public final class BillingDtos {
    private BillingDtos() {}

    public record GenerateBillsRequest(
            @NotNull Long propertyId,
            @NotBlank @Pattern(regexp = "^\\d{4}-(0[1-9]|1[0-2])$", message = "Month must use YYYY-MM format") String month,
            @NotEmpty List<@Valid ReadingInput> readings) {}

    public record ReadingInput(
            @NotNull Long unitId,
            @NotNull @DecimalMin("0.000") @Digits(integer = 9, fraction = 3) BigDecimal currentReading) {}

    public record MonthlyPreviewResponse(Long propertyId, String propertyName, String month, List<MonthlyUnitResponse> units) {}

    public record MonthlyUnitResponse(Long unitId, String unitNumber, Long tenantId, String tenantName,
                                      String tenantPhone, boolean active, BigDecimal monthlyRent,
                                      BigDecimal waterMaintenance, BigDecimal generalMaintenance,
                                      BigDecimal previousReading, BigDecimal currentReading,
                                      BigDecimal electricityRate, BigDecimal previousDues,
                                      BillDtos.BillResponse existingBill) {}
}
