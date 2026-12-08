package in.rentledger.controller;

import in.rentledger.dto.TenantDtos.TenantEditRequest;
import in.rentledger.dto.TenantDtos.TenantRequest;
import in.rentledger.dto.TenantDtos.TenantResponse;
import in.rentledger.dto.TenantDtos.VacateRequest;
import in.rentledger.service.TenantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tenants")
@RequiredArgsConstructor
public class TenantController {
    private final TenantService tenantService;

    @GetMapping
    public List<TenantResponse> list() {
        return tenantService.listTenants();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TenantResponse create(@Valid @RequestBody TenantRequest request) {
        return tenantService.create(request);
    }

    @PutMapping("/{id}")
    public TenantResponse update(@PathVariable Long id, @Valid @RequestBody TenantRequest request) {
        return tenantService.update(id, request);
    }

    @PatchMapping("/{id}")
    public TenantResponse updateDetails(@PathVariable Long id, @Valid @RequestBody TenantEditRequest request) {
        return tenantService.updateDetails(id, request);
    }

    @PostMapping("/{id}/vacate")
    public TenantResponse vacate(@PathVariable Long id, @Valid @RequestBody VacateRequest request) {
        return tenantService.vacate(id, request.vacateDate());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        tenantService.delete(id);
    }
}
