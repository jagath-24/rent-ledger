package in.rentledger.repository;

import in.rentledger.entity.Bill;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BillRepository extends JpaRepository<Bill, Long> {
    @EntityGraph(attributePaths = {"unit", "unit.property", "tenant", "meterReading"})
    List<Bill> findByBillingMonthAndUnit_Property_IdOrderByUnit_UnitNumberAsc(LocalDate month, Long propertyId);

    @EntityGraph(attributePaths = {"unit", "unit.property", "tenant", "meterReading"})
    List<Bill> findByBillingMonthOrderByUnit_UnitNumberAsc(LocalDate month);

    @EntityGraph(attributePaths = {"unit", "unit.property", "tenant", "meterReading"})
    List<Bill> findByUnit_IdOrderByBillingMonthDesc(Long unitId);

    @EntityGraph(attributePaths = {"unit", "unit.property", "tenant", "meterReading"})
    List<Bill> findByTenant_IdOrderByBillingMonthDesc(Long tenantId);

    @EntityGraph(attributePaths = {"unit", "unit.property", "tenant", "meterReading"})
    Optional<Bill> findByUnit_IdAndBillingMonth(Long unitId, LocalDate month);

    @EntityGraph(attributePaths = {"unit", "unit.property", "tenant", "meterReading"})
    List<Bill> findByRolledForwardFalseAndBillingMonthBeforeAndUnit_IdOrderByBillingMonthAsc(LocalDate month, Long unitId);

    @EntityGraph(attributePaths = {"unit", "unit.property", "tenant", "meterReading"})
    List<Bill> findByRolledForwardFalseOrderByBillingMonthAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Bill b where b.id = :id")
    Optional<Bill> findByIdForUpdate(@Param("id") Long id);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.bill.id = :billId")
    java.math.BigDecimal sumPaymentsForBill(@Param("billId") Long billId);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.paymentDate >= :start and p.paymentDate < :end")
    java.math.BigDecimal sumPaymentsBetween(@Param("start") LocalDate start, @Param("end") LocalDate end);

    boolean existsByUnit_Id(Long unitId);
    boolean existsByTenant_Id(Long tenantId);
    boolean existsByUnit_Property_Id(Long propertyId);
}
