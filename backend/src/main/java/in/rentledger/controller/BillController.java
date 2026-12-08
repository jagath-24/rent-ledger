package in.rentledger.controller;

import in.rentledger.dto.BillDtos.BillResponse;
import in.rentledger.service.BillPdfService;
import in.rentledger.service.BillQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/v1/bills")
@RequiredArgsConstructor
public class BillController {
    private final BillQueryService billQueryService;
    private final BillPdfService billPdfService;

    @GetMapping
    public List<BillResponse> list(@RequestParam(required = false) Long unitId, @RequestParam(required = false) Long tenantId) {
        return billQueryService.list(unitId, tenantId);
    }

    @GetMapping("/{id}")
    public BillResponse get(@PathVariable Long id) {
        return billQueryService.get(id);
    }

    @GetMapping(value = "/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
        var result = billPdfService.create(id);
        String filename = "rent-bill-" + result.unitNumber() + "-" + result.month() + ".pdf";
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + java.net.URLEncoder.encode(filename, StandardCharsets.UTF_8).replace("+", "%20"))
                .body(result.bytes());
    }
}
