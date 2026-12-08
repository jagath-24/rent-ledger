package in.rentledger.controller;

import in.rentledger.dto.BillDtos.BillResponse;
import in.rentledger.dto.BillingDtos.GenerateBillsRequest;
import in.rentledger.dto.BillingDtos.MonthlyPreviewResponse;
import in.rentledger.service.BillingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api/v1/billing/monthly")
@RequiredArgsConstructor
public class BillingController {
    private final BillingService billingService;

    @GetMapping
    public MonthlyPreviewResponse preview(@RequestParam Long propertyId, @RequestParam(required = false) String month) {
        return billingService.preview(propertyId, parseMonth(month));
    }

    @PostMapping("/generate")
    @ResponseStatus(HttpStatus.CREATED)
    public List<BillResponse> generate(@Valid @RequestBody GenerateBillsRequest request) {
        return billingService.generate(request);
    }

    private static YearMonth parseMonth(String value) {
        return value == null || value.isBlank() ? YearMonth.now(ZoneId.of("Asia/Kolkata")) : YearMonth.parse(value);
    }
}
