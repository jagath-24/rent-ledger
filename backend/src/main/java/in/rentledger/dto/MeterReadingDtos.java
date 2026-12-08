package in.rentledger.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class MeterReadingDtos {
    private MeterReadingDtos() {}

    public record MeterReadingRequest(
            @NotNull LocalDate readingMonth,
            @NotNull @DecimalMin("0.000") @Digits(integer = 9, fraction = 3) BigDecimal previousReading,
            @NotNull @DecimalMin("0.000") @Digits(integer = 9, fraction = 3) BigDecimal currentReading) {}

    public record MeterReadingResponse(
            Long id,
            Long unitId,
            LocalDate readingMonth,
            BigDecimal previousReading,
            BigDecimal currentReading,
            BigDecimal unitsConsumed) {}
}
