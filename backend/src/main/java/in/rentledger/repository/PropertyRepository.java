package in.rentledger.repository;

import in.rentledger.entity.Property;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PropertyRepository extends JpaRepository<Property, Long> {
    @EntityGraph(attributePaths = {"units"})
    List<Property> findAllByOrderByIdAsc();

    @EntityGraph(attributePaths = {"units"})
    Optional<Property> findWithUnitsById(Long id);
}
