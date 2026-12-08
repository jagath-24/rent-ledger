package in.rentledger.service;

import in.rentledger.dto.MeterReadingDtos.MeterReadingRequest;
import in.rentledger.dto.MeterReadingDtos.MeterReadingResponse;
import in.rentledger.entity.MeterReading;
import in.rentledger.entity.Unit;
import in.rentledger.repository.MeterReadingRepository;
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
public class MeterReadingService {
    private final MeterReadingRepository meterReadingRepository;
    private final UnitRepository unitRepository;

    public MeterReadingResponse addReading(Long unitId, MeterReadingRequest request) {
        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rental unit not found"));

        if (request.currentReading().compareTo(request.previousReading()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Current reading must be greater than or equal to the previous reading.");
        }

        if (meterReadingRepository.findByUnit_IdAndReadingMonth(unitId, request.readingMonth()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A meter reading for this unit and month already exists.");
        }

        MeterReading reading = new MeterReading();
        reading.setUnit(unit);
        reading.setReadingMonth(request.readingMonth());
        reading.setPreviousReading(request.previousReading().setScale(3, java.math.RoundingMode.HALF_UP));
        reading.setCurrentReading(request.currentReading().setScale(3, java.math.RoundingMode.HALF_UP));
        BigDecimal consumed = request.currentReading().subtract(request.previousReading())
                .setScale(3, java.math.RoundingMode.HALF_UP);
        reading.setUnitsConsumed(consumed);

        return toResponse(meterReadingRepository.save(reading));
    }

    @Transactional(readOnly = true)
    public List<MeterReadingResponse> listReadings(Long unitId) {
        if (!unitRepository.existsById(unitId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Rental unit not found");
        }
        return meterReadingRepository.findByUnit_IdOrderByReadingMonthDesc(unitId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private MeterReadingResponse toResponse(MeterReading reading) {
        return new MeterReadingResponse(
                reading.getId(),
                reading.getUnit().getId(),
                reading.getReadingMonth(),
                reading.getPreviousReading(),
                reading.getCurrentReading(),
                reading.getUnitsConsumed());
    }
}
