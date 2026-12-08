package in.rentledger.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class TenantDtos {
    private TenantDtos() {}

    public record TenantRequest(
            @NotNull Long unitId,
            @NotBlank @Size(max = 160) String name,
            @NotBlank @Pattern(regexp = "^[+0-9() .-]{7,30}$", message = "Enter a valid phone number") String phone,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal advance,
            @NotNull LocalDate moveInDate) {}

    public record TenantEditRequest(
            @NotBlank @Size(max = 160) String fullName,
            @NotBlank @Pattern(regexp = "^[+0-9() .-]{7,30}$", message = "Enter a valid phone number") String phone,
            @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal advance,
            @NotNull LocalDate moveInDate) {}

    public record VacateRequest(@NotNull LocalDate vacateDate) {}

    public record TenantResponse(Long id, Long unitId, String unitNumber, String propertyName, String name,
                                 String phone, BigDecimal advance, LocalDate moveInDate, LocalDate vacateDate,
                                 boolean active) {}
}
