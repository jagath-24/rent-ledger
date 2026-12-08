package in.rentledger.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public final class PropertyDtos {
    private PropertyDtos() {}

    public record PropertyRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 500) String address,
            @NotNull @DecimalMin("0.00") @Digits(integer = 8, fraction = 4) BigDecimal electricityRate) {}

    public record UnitRequest(
            @NotBlank @Size(max = 40) String unitNumber,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal monthlyRent,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal waterMaintenance,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal generalMaintenance) {}

    public record MaintenanceRequest(
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal waterMaintenance,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal generalMaintenance) {}

    public record UnitResponse(Long id, Long propertyId, String unitNumber, BigDecimal monthlyRent,
                               BigDecimal waterMaintenance, BigDecimal generalMaintenance,
                               TenantDtos.TenantResponse activeTenant, boolean occupied) {}

    public record PropertyResponse(Long id, String name, String address, BigDecimal electricityRate,
                                   List<UnitResponse> units) {}
}
