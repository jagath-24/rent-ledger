package in.rentledger.controller;

import in.rentledger.dto.PropertyDtos.MaintenanceRequest;
import in.rentledger.dto.PropertyDtos.PropertyRequest;
import in.rentledger.dto.PropertyDtos.PropertyResponse;
import in.rentledger.dto.PropertyDtos.UnitRequest;
import in.rentledger.dto.PropertyDtos.UnitResponse;
import in.rentledger.service.PropertyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class PropertyController {
    private final PropertyService propertyService;

    @GetMapping("/properties")
    public List<PropertyResponse> listProperties() {
        return propertyService.listProperties();
    }

    @GetMapping("/properties/{id}")
    public PropertyResponse getProperty(@PathVariable Long id) {
        return propertyService.getProperty(id);
    }

    @PostMapping("/properties")
    @ResponseStatus(HttpStatus.CREATED)
    public PropertyResponse createProperty(@Valid @RequestBody PropertyRequest request) {
        return propertyService.createProperty(request);
    }

    @PutMapping("/properties/{id}")
    public PropertyResponse updateProperty(@PathVariable Long id, @Valid @RequestBody PropertyRequest request) {
        return propertyService.updateProperty(id, request);
    }

    @DeleteMapping("/properties/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProperty(@PathVariable Long id) {
        propertyService.deleteProperty(id);
    }

    @PostMapping("/properties/{propertyId}/units")
    @ResponseStatus(HttpStatus.CREATED)
    public UnitResponse createUnit(@PathVariable Long propertyId, @Valid @RequestBody UnitRequest request) {
        return propertyService.createUnit(propertyId, request);
    }

    @PutMapping("/units/{id}")
    public UnitResponse updateUnit(@PathVariable Long id, @Valid @RequestBody UnitRequest request) {
        return propertyService.updateUnit(id, request);
    }

    @PutMapping("/units/{id}/maintenance")
    public UnitResponse updateMaintenance(@PathVariable Long id, @Valid @RequestBody MaintenanceRequest request) {
        return propertyService.updateMaintenance(id, request);
    }

    @DeleteMapping("/units/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteUnit(@PathVariable Long id) {
        propertyService.deleteUnit(id);
    }
}
