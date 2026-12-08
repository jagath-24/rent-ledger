package in.rentledger.controller;

import in.rentledger.dto.ReportDtos.MonthlyReportResponse;
import in.rentledger.service.BillQueryService;
import in.rentledger.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class ReportController {
    private final BillQueryService billQueryService;

    @GetMapping("/monthly")
    public MonthlyReportResponse monthly(@RequestParam(required = false) Long propertyId,
                                         @RequestParam(required = false) String month) {
        return billQueryService.report(propertyId, parseMonth(month));
    }

    @GetMapping(value = "/monthly/export", produces = "text/csv")
    public ResponseEntity<byte[]> export(@RequestParam(required = false) Long propertyId,
                                         @RequestParam(required = false) String month) {
        var report = billQueryService.report(propertyId, parseMonth(month));
        byte[] bytes = csv(report).getBytes(StandardCharsets.UTF_8);
        String filename = "rent-report-" + report.month() + ".csv";
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(bytes);
    }

    private static YearMonth parseMonth(String value) {
        return value == null || value.isBlank() ? DashboardService.currentMonth() : YearMonth.parse(value);
    }

    private static String csv(MonthlyReportResponse report) {
        List<String> header = List.of("Month", "Property", "Unit", "Tenant", "Rent", "Water maintenance", "General maintenance", "Previous meter", "Current meter", "Electricity units", "Electricity rate", "Electricity charge", "Previous dues", "Total", "Paid", "Outstanding", "Status");
        StringBuilder output = new StringBuilder("\uFEFF");
        output.append(header.stream().map(ReportController::escape).collect(java.util.stream.Collectors.joining(","))).append("\r\n");
        for (var bill : report.bills()) {
            List<String> row = List.of(report.month(), bill.propertyName(), bill.unitNumber(), bill.tenantName(), bill.rent().toPlainString(),
                    bill.waterMaintenance().toPlainString(), bill.generalMaintenance().toPlainString(), bill.meterPrevious().toPlainString(),
                    bill.meterCurrent().toPlainString(), bill.electricityUnits().toPlainString(), bill.electricityRate().toPlainString(),
                    bill.electricityCharge().toPlainString(), bill.previousDues().toPlainString(), bill.totalAmount().toPlainString(),
                    bill.totalPaid().toPlainString(), bill.outstanding().toPlainString(), bill.status());
            output.append(row.stream().map(ReportController::escape).collect(java.util.stream.Collectors.joining(","))).append("\r\n");
        }
        return output.toString();
    }

    private static String escape(String value) {
        String clean = value == null ? "" : value;
        return "\"" + clean.replace("\"", "\"\"") + "\"";
    }
}
