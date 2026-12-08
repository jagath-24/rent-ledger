package in.rentledger;

import in.rentledger.entity.Property;
import in.rentledger.entity.Unit;
import in.rentledger.repository.PropertyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@SpringBootApplication
public class RentLedgerApplication {
    public static void main(String[] args) {
        SpringApplication.run(RentLedgerApplication.class, args);
    }

    @Bean
    CommandLineRunner seedProperties(PropertyRepository properties) {
        return new InitialDataSeeder(properties);
    }

    @RequiredArgsConstructor
    static class InitialDataSeeder implements CommandLineRunner {
        private final PropertyRepository properties;

        @Override
        @Transactional
        public void run(String... args) {
            if (properties.count() != 0) return;
            var houseA = new Property();
            houseA.setName("House A");
            houseA.setAddress("Velachery, Chennai");
            houseA.setElectricityRate(new BigDecimal("8.0000"));
            houseA.setUnits(List.of(
                    unit("A-01", "18000.00", "800.00", "1200.00"),
                    unit("A-02", "16500.00", "800.00", "1200.00"),
                    unit("A-03", "17500.00", "800.00", "1200.00"),
                    unit("A-04", "15000.00", "750.00", "1000.00")
            ));
            var houseB = new Property();
            houseB.setName("House B");
            houseB.setAddress("Thiruvanmiyur, Chennai");
            houseB.setElectricityRate(new BigDecimal("8.5000"));
            houseB.setUnits(List.of(
                    unit("B-01", "22000.00", "900.00", "1400.00"),
                    unit("B-02", "20000.00", "900.00", "1400.00"),
                    unit("B-03", "19500.00", "850.00", "1300.00")
            ));
            properties.saveAll(List.of(houseA, houseB));
        }

        private static Unit unit(String number, String rent, String water, String general) {
            var unit = new Unit();
            unit.setUnitNumber(number);
            unit.setMonthlyRent(new BigDecimal(rent));
            unit.setWaterMaintenance(new BigDecimal(water));
            unit.setGeneralMaintenance(new BigDecimal(general));
            return unit;
        }
    }
}
