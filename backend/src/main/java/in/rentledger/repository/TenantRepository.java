package in.rentledger.repository;

import in.rentledger.entity.Tenant;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.time.LocalDate;
import java.util.Optional;

public interface TenantRepository extends JpaRepository<Tenant, Long> {
    @EntityGraph(attributePaths = {"unit", "unit.property"})
    List<Tenant> findAllByOrderByMoveInDateDesc();

    @EntityGraph(attributePaths = {"unit", "unit.property"})
    List<Tenant> findByUnit_IdOrderByMoveInDateDesc(Long unitId);

    @EntityGraph(attributePaths = {"unit", "unit.property"})
    Optional<Tenant> findFirstByUnit_IdAndVacateDateIsNullOrderByMoveInDateDesc(Long unitId);

    @EntityGraph(attributePaths = {"unit", "unit.property"})
    @Query("select t from Tenant t where t.unit.id = :unitId and t.moveInDate <= :periodEnd and (t.vacateDate is null or t.vacateDate >= :periodStart) order by t.moveInDate desc")
    List<Tenant> findByUnitAndBillingPeriod(@Param("unitId") Long unitId, @Param("periodStart") LocalDate periodStart, @Param("periodEnd") LocalDate periodEnd);

    boolean existsByUnit_Id(Long unitId);
    boolean existsByUnit_IdAndVacateDateIsNull(Long unitId);
}
