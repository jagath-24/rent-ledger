package in.rentledger.repository;

import in.rentledger.entity.MeterReading;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MeterReadingRepository extends JpaRepository<MeterReading, Long> {
    Optional<MeterReading> findTopByUnit_IdAndReadingMonthLessThanOrderByReadingMonthDesc(Long unitId, LocalDate month);
    Optional<MeterReading> findByUnit_IdAndReadingMonth(Long unitId, LocalDate month);
    List<MeterReading> findByUnit_IdOrderByReadingMonthDesc(Long unitId);
}
