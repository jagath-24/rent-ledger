CREATE DATABASE IF NOT EXISTS rentledger CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE rentledger;

CREATE TABLE IF NOT EXISTS property (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    address VARCHAR(500) NOT NULL,
    electricity_rate DECIMAL(12,4) NOT NULL DEFAULT 0.0000,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_property_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS unit (
    id BIGINT NOT NULL AUTO_INCREMENT,
    property_id BIGINT NOT NULL,
    unit_number VARCHAR(40) NOT NULL,
    monthly_rent DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    water_maintenance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    general_maintenance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_unit_property_number (property_id, unit_number),
    KEY idx_unit_property (property_id),
    CONSTRAINT fk_unit_property FOREIGN KEY (property_id) REFERENCES property (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tenant (
    id BIGINT NOT NULL AUTO_INCREMENT,
    unit_id BIGINT NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    advance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    move_in_date DATE NOT NULL,
    vacate_date DATE NULL,
    active_unit_id BIGINT GENERATED ALWAYS AS (CASE WHEN vacate_date IS NULL THEN unit_id ELSE NULL END) STORED,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_tenant_one_active_per_unit (active_unit_id),
    KEY idx_tenant_unit_movein (unit_id, move_in_date),
    KEY idx_tenant_phone (phone),
    CONSTRAINT fk_tenant_unit FOREIGN KEY (unit_id) REFERENCES unit (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS meter_reading (
    id BIGINT NOT NULL AUTO_INCREMENT,
    unit_id BIGINT NOT NULL,
    reading_month DATE NOT NULL COMMENT 'First day of billing month; year and month together identify the period',
    previous_reading DECIMAL(12,3) NOT NULL,
    current_reading DECIMAL(12,3) NOT NULL,
    units_consumed DECIMAL(12,3) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_meter_unit_month (unit_id, reading_month),
    KEY idx_meter_month_unit (reading_month, unit_id),
    CONSTRAINT chk_meter_nonnegative CHECK (previous_reading >= 0 AND current_reading >= previous_reading AND units_consumed >= 0),
    CONSTRAINT fk_meter_unit FOREIGN KEY (unit_id) REFERENCES unit (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bill (
    id BIGINT NOT NULL AUTO_INCREMENT,
    unit_id BIGINT NOT NULL,
    tenant_id BIGINT NOT NULL,
    meter_reading_id BIGINT NOT NULL,
    billing_month DATE NOT NULL COMMENT 'First day of billing month; unique per unit and period',
    tenant_name VARCHAR(160) NOT NULL,
    tenant_phone VARCHAR(30) NOT NULL,
    rent DECIMAL(12,2) NOT NULL,
    water_maintenance DECIMAL(12,2) NOT NULL,
    general_maintenance DECIMAL(12,2) NOT NULL,
    electricity_units DECIMAL(12,3) NOT NULL,
    electricity_rate DECIMAL(12,4) NOT NULL,
    electricity_charge DECIMAL(12,2) NOT NULL,
    previous_dues DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12,2) NOT NULL,
    total_paid DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    rolled_forward BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_bill_unit_month (unit_id, billing_month),
    UNIQUE KEY uk_bill_meter_reading (meter_reading_id),
    KEY idx_bill_month_status (billing_month, status),
    KEY idx_bill_tenant_month (tenant_id, billing_month),
    KEY idx_bill_unit_month (unit_id, billing_month),
    KEY idx_bill_open_rollover (unit_id, rolled_forward, billing_month),
    CONSTRAINT chk_bill_amounts CHECK (rent >= 0 AND water_maintenance >= 0 AND general_maintenance >= 0 AND electricity_charge >= 0 AND previous_dues >= 0 AND total_amount >= 0 AND total_paid >= 0 AND total_paid <= total_amount),
    CONSTRAINT fk_bill_unit FOREIGN KEY (unit_id) REFERENCES unit (id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_bill_tenant FOREIGN KEY (tenant_id) REFERENCES tenant (id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_bill_meter_reading FOREIGN KEY (meter_reading_id) REFERENCES meter_reading (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payment (
    id BIGINT NOT NULL AUTO_INCREMENT,
    bill_id BIGINT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    payment_mode VARCHAR(12) NOT NULL,
    payment_date DATE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_payment_bill_date (bill_id, payment_date),
    KEY idx_payment_date_mode (payment_date, payment_mode),
    CONSTRAINT chk_payment_amount CHECK (amount > 0),
    CONSTRAINT chk_payment_mode CHECK (payment_mode IN ('CASH', 'UPI', 'BANK')),
    CONSTRAINT fk_payment_bill FOREIGN KEY (bill_id) REFERENCES bill (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO property (id, name, address, electricity_rate) VALUES
    (1, 'House A', 'Velachery, Chennai', 8.0000),
    (2, 'House B', 'Thiruvanmiyur, Chennai', 8.5000)
ON DUPLICATE KEY UPDATE name = VALUES(name), address = VALUES(address), electricity_rate = VALUES(electricity_rate);

INSERT INTO unit (id, property_id, unit_number, monthly_rent, water_maintenance, general_maintenance) VALUES
    (1, 1, 'A-01', 18000.00, 800.00, 1200.00),
    (2, 1, 'A-02', 16500.00, 800.00, 1200.00),
    (3, 1, 'A-03', 17500.00, 800.00, 1200.00),
    (4, 1, 'A-04', 15000.00, 750.00, 1000.00),
    (5, 2, 'B-01', 22000.00, 900.00, 1400.00),
    (6, 2, 'B-02', 20000.00, 900.00, 1400.00),
    (7, 2, 'B-03', 19500.00, 850.00, 1300.00)
ON DUPLICATE KEY UPDATE unit_number = VALUES(unit_number), monthly_rent = VALUES(monthly_rent), water_maintenance = VALUES(water_maintenance), general_maintenance = VALUES(general_maintenance);
