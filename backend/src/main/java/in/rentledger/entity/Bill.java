package in.rentledger.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "bill", uniqueConstraints = {
        @UniqueConstraint(name = "uk_bill_unit_month", columnNames = {"unit_id", "billing_month"}),
        @UniqueConstraint(name = "uk_bill_meter_reading", columnNames = "meter_reading_id")
})
public class Bill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "unit_id", nullable = false)
    private Unit unit;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tenant_id", nullable = false)
    private Tenant tenant;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "meter_reading_id", nullable = false, unique = true)
    private MeterReading meterReading;

    @Column(name = "billing_month", nullable = false)
    private LocalDate billingMonth;

    @Column(name = "tenant_name", nullable = false, length = 160)
    private String tenantName;

    @Column(name = "tenant_phone", nullable = false, length = 30)
    private String tenantPhone;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal rent;

    @Column(name = "water_maintenance", nullable = false, precision = 12, scale = 2)
    private BigDecimal waterMaintenance;

    @Column(name = "general_maintenance", nullable = false, precision = 12, scale = 2)
    private BigDecimal generalMaintenance;

    @Column(name = "electricity_units", nullable = false, precision = 12, scale = 3)
    private BigDecimal electricityUnits;

    @Column(name = "electricity_rate", nullable = false, precision = 12, scale = 4)
    private BigDecimal electricityRate;

    @Column(name = "electricity_charge", nullable = false, precision = 12, scale = 2)
    private BigDecimal electricityCharge;

    @Column(name = "previous_dues", nullable = false, precision = 12, scale = 2)
    private BigDecimal previousDues = BigDecimal.ZERO;

    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "total_paid", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalPaid = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private BillStatus status = BillStatus.PENDING;

    @Column(name = "rolled_forward", nullable = false)
    private boolean rolledForward;

    public BigDecimal getOutstanding() {
        if (rolledForward) return BigDecimal.ZERO.setScale(2);
        return totalAmount.subtract(totalPaid).max(BigDecimal.ZERO).setScale(2, java.math.RoundingMode.HALF_UP);
    }
}
