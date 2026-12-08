package in.rentledger.controller;

import in.rentledger.dto.ReportDtos.DashboardResponse;
import in.rentledger.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
public class DashboardController {
    private final DashboardService dashboardService;

    @GetMapping
    public DashboardResponse get(@RequestParam(required = false) String month) {
        return dashboardService.get(month == null || month.isBlank() ? DashboardService.currentMonth() : YearMonth.parse(month));
    }
}
