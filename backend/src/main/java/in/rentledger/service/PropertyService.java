package in.rentledger.service;

import in.rentledger.dto.PropertyDtos.MaintenanceRequest;
import in.rentledger.dto.PropertyDtos.PropertyRequest;
import in.rentledger.dto.PropertyDtos.PropertyResponse;
import in.rentledger.dto.PropertyDtos.UnitRequest;
import in.rentledger.dto.PropertyDtos.UnitResponse;
import in.rentledger.dto.TenantDtos.TenantResponse;
import in.rentledger.entity.Property;
import in.rentledger.entity.Unit;
import in.rentledger.repository.BillRepository;
import in.rentledger.repository.PropertyRepository;
import in.rentledger.repository.TenantRepository;
import in.rentledger.repository.UnitRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PropertyService {
    private final PropertyRepository propertyRepository;
    private final UnitRepository unitRepository;
    private final TenantRepository tenantRepository;
    private final BillRepository billRepository;

    @Transactional(readOnly = true)
    public List<PropertyResponse> listProperties() {
        return propertyRepository.findAllByOrderByIdAsc().stream().map(this::toPropertyResponse).toList();
    }

    @Transactional(readOnly = true)
    public PropertyResponse getProperty(Long id) {
        return toPropertyResponse(findProperty(id));
    }

    public PropertyResponse createProperty(PropertyRequest request) {
        Property property = new Property();
        apply(property, request);
        return toPropertyResponse(propertyRepository.save(property));
    }

    public PropertyResponse updateProperty(Long id, PropertyRequest request) {
        Property property = findProperty(id);
        apply(property, request);
        return toPropertyResponse(propertyRepository.save(property));
    }

    public void deleteProperty(Long id) {
        Property property = findProperty(id);
        if (unitRepository.existsByProperty_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Remove rental units first. Properties with unit or billing history are retained.");
        }
        propertyRepository.delete(property);
    }

    public UnitResponse createUnit(Long propertyId, UnitRequest request) {
        Property property = findProperty(propertyId);
        Unit unit = new Unit();
        unit.setProperty(property);
        apply(unit, request);
        return toUnitResponse(unitRepository.save(unit));
    }

    public UnitResponse updateUnit(Long id, UnitRequest request) {
        Unit unit = unitRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rental unit not found"));
        apply(unit, request);
        return toUnitResponse(unitRepository.save(unit));
    }

    public UnitResponse updateMaintenance(Long id, MaintenanceRequest request) {
        Unit unit = unitRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rental unit not found"));
        unit.setWaterMaintenance(money(request.waterMaintenance()));
        unit.setGeneralMaintenance(money(request.generalMaintenance()));
        return toUnitResponse(unitRepository.save(unit));
    }

    public void deleteUnit(Long id) {
        Unit unit = unitRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rental unit not found"));
        if (tenantRepository.existsByUnit_Id(id) || billRepository.existsByUnit_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Units with tenancy or billing history cannot be deleted.");
        }
        unitRepository.delete(unit);
    }

    private Property findProperty(Long id) {
        return propertyRepository.findWithUnitsById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Property not found"));
    }

    private static void apply(Property property, PropertyRequest request) {
        property.setName(request.name().trim());
        property.setAddress(request.address().trim());
        property.setElectricityRate(moneyRate(request.electricityRate()));
    }

    private static void apply(Unit unit, UnitRequest request) {
        unit.setUnitNumber(request.unitNumber().trim());
        unit.setMonthlyRent(money(request.monthlyRent()));
        unit.setWaterMaintenance(money(request.waterMaintenance()));
        unit.setGeneralMaintenance(money(request.generalMaintenance()));
    }

    private PropertyResponse toPropertyResponse(Property property) {
        List<UnitResponse> units = property.getUnits().stream().map(this::toUnitResponse).toList();
        return new PropertyResponse(property.getId(), property.getName(), property.getAddress(), property.getElectricityRate(), units);
    }

    private UnitResponse toUnitResponse(Unit unit) {
        var tenant = tenantRepository.findFirstByUnit_IdAndVacateDateIsNullOrderByMoveInDateDesc(unit.getId());
        TenantResponse active = tenant.map(item -> new TenantResponse(item.getId(), unit.getId(), unit.getUnitNumber(), unit.getProperty().getName(), item.getFullName(), item.getPhone(), item.getAdvance(), item.getMoveInDate(), item.getVacateDate(), true)).orElse(null);
        return new UnitResponse(unit.getId(), unit.getProperty().getId(), unit.getUnitNumber(), unit.getMonthlyRent(), unit.getWaterMaintenance(), unit.getGeneralMaintenance(), active, active != null);
    }

    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private static BigDecimal moneyRate(BigDecimal value) {
        return value.setScale(4, java.math.RoundingMode.HALF_UP);
    }
}
