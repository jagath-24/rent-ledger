package in.rentledger.repository;

import in.rentledger.entity.Unit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UnitRepository extends JpaRepository<Unit, Long> {
    List<Unit> findByProperty_IdOrderByIdAsc(Long propertyId);
    boolean existsByProperty_Id(Long propertyId);
}
