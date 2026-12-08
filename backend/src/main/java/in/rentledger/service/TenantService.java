package in.rentledger.service;

import in.rentledger.dto.TenantDtos.TenantEditRequest;
import in.rentledger.dto.TenantDtos.TenantRequest;
import in.rentledger.dto.TenantDtos.TenantResponse;
import in.rentledger.entity.Tenant;
import in.rentledger.repository.BillRepository;
import in.rentledger.repository.TenantRepository;
import in.rentledger.repository.UnitRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TenantService {
    private static final ZoneId CHENNAI_ZONE = ZoneId.of("Asia/Kolkata");
    private final TenantRepository tenantRepository;
    private final UnitRepository unitRepository;
    private final BillRepository billRepository;

    @Transactional(readOnly = true)
    public List<TenantResponse> listTenants() {
        return tenantRepository.findAllByOrderByMoveInDateDesc().stream().map(this::toResponse).toList();
    }

    public TenantResponse create(TenantRequest request) {
        var unit = unitRepository.findById(request.unitId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rental unit not found"));
        if (tenantRepository.existsByUnit_IdAndVacateDateIsNull(unit.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This unit already has an active tenant.");
        }
        validateMoveIn(request.moveInDate());
        Tenant tenant = new Tenant();
        tenant.setUnit(unit);
        apply(tenant, request);
        return toResponse(tenantRepository.save(tenant));
    }

    public TenantResponse update(Long id, TenantRequest request) {
        Tenant tenant = findTenant(id);
        if (!tenant.getUnit().getId().equals(request.unitId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A tenancy's unit cannot be changed. Vacate it and create a new tenancy instead.");
        }
        validateMoveIn(request.moveInDate());
        if (tenant.getVacateDate() != null && request.moveInDate().isAfter(tenant.getVacateDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Move-in date cannot be after the vacate date.");
        }
        apply(tenant, request);
        return toResponse(tenantRepository.save(tenant));
    }

    public TenantResponse updateDetails(Long id, TenantEditRequest request) {
        Tenant tenant = findTenant(id);
        validateMoveIn(request.moveInDate());
        if (tenant.getVacateDate() != null && request.moveInDate().isAfter(tenant.getVacateDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Move-in date cannot be after the vacate date.");
        }
        tenant.setFullName(request.fullName().trim());
        tenant.setPhone(request.phone().trim());
        tenant.setAdvance(request.advance().setScale(2, java.math.RoundingMode.HALF_UP));
        tenant.setMoveInDate(request.moveInDate());
        return toResponse(tenantRepository.save(tenant));
    }

    public TenantResponse vacate(Long id, LocalDate date) {
        Tenant tenant = findTenant(id);
        if (tenant.getVacateDate() != null) throw new ResponseStatusException(HttpStatus.CONFLICT, "This tenancy has already been vacated.");
        if (date.isBefore(tenant.getMoveInDate())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vacate date cannot be before the move-in date.");
        if (date.isAfter(LocalDate.now(CHENNAI_ZONE))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vacate date cannot be in the future.");
        tenant.setVacateDate(date);
        return toResponse(tenantRepository.save(tenant));
    }

    public void delete(Long id) {
        Tenant tenant = findTenant(id);
        if (billRepository.existsByTenant_Id(id)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Tenants with billing history must be vacated, not deleted.");
        tenantRepository.delete(tenant);
    }

    private Tenant findTenant(Long id) {
        return tenantRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tenant not found"));
    }

    private static void validateMoveIn(LocalDate moveInDate) {
        if (moveInDate.isAfter(LocalDate.now(CHENNAI_ZONE))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Move-in date cannot be in the future.");
    }

    private static void apply(Tenant tenant, TenantRequest request) {
        tenant.setFullName(request.name().trim());
        tenant.setPhone(request.phone().trim());
        tenant.setAdvance(request.advance().setScale(2, java.math.RoundingMode.HALF_UP));
        tenant.setMoveInDate(request.moveInDate());
    }

    private TenantResponse toResponse(Tenant tenant) {
        var unit = tenant.getUnit();
        return new TenantResponse(tenant.getId(), unit.getId(), unit.getUnitNumber(), unit.getProperty().getName(), tenant.getFullName(), tenant.getPhone(), tenant.getAdvance(), tenant.getMoveInDate(), tenant.getVacateDate(), tenant.isActive());
    }
}
