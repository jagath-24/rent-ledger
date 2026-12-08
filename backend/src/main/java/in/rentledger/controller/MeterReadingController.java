package in.rentledger.controller;

import in.rentledger.dto.MeterReadingDtos.MeterReadingRequest;
import in.rentledger.dto.MeterReadingDtos.MeterReadingResponse;
import in.rentledger.service.MeterReadingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class MeterReadingController {
    private final MeterReadingService meterReadingService;

    @PostMapping("/units/{unitId}/meter-readings")
    @ResponseStatus(HttpStatus.CREATED)
    public MeterReadingResponse addReading(@PathVariable Long unitId,
                                           @Valid @RequestBody MeterReadingRequest request) {
        return meterReadingService.addReading(unitId, request);
    }

    @GetMapping("/units/{unitId}/meter-readings")
    public List<MeterReadingResponse> listReadings(@PathVariable Long unitId) {
        return meterReadingService.listReadings(unitId);
    }
}
