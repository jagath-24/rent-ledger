package in.rentledger.dto;

import java.math.BigDecimal;
import java.util.List;

public final class ReportDtos {
    private ReportDtos() {}

    public record UnitStatusResponse(Long unitId, String unitNumber, String propertyName, String tenantName,
                                     BigDecimal totalAmount, BigDecimal totalPaid, BigDecimal outstanding,
                                     String status) {}

    public record DashboardResponse(String month, BigDecimal expected, BigDecimal collected,
                                    BigDecimal pendingDues, int occupied, int totalUnits,
                                    int paidCount, int partialCount, int pendingCount,
                                    List<UnitStatusResponse> units) {}

    public record MonthlyReportResponse(String month, String propertyName, BigDecimal expected,
                                        BigDecimal collected, BigDecimal outstanding,
                                        List<BillDtos.BillResponse> bills) {}
}
