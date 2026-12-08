package in.rentledger.service;

import in.rentledger.entity.Bill;
import in.rentledger.entity.MeterReading;
import in.rentledger.entity.Property;
import in.rentledger.entity.Unit;
import in.rentledger.repository.BillRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class BillPdfServiceTest {
    @Test
    void createsPdfForTamilTenantAndPropertyNames() throws Exception {
        Property property = new Property();
        property.setName("House A");
        property.setAddress("Velachery, சென்னை");

        Unit unit = new Unit();
        unit.setProperty(property);
        unit.setUnitNumber("A-01");

        MeterReading reading = new MeterReading();
        reading.setPreviousReading(new BigDecimal("100.000"));
        reading.setCurrentReading(new BigDecimal("125.000"));
        reading.setUnitsConsumed(new BigDecimal("25.000"));

        Bill bill = new Bill();
        bill.setUnit(unit);
        bill.setMeterReading(reading);
        bill.setBillingMonth(LocalDate.of(2026, 12, 1));
        bill.setTenantName("மீனா குமார்");
        bill.setTenantPhone("+91 90000 00000");
        bill.setRent(new BigDecimal("18000.00"));
        bill.setWaterMaintenance(new BigDecimal("800.00"));
        bill.setGeneralMaintenance(new BigDecimal("1200.00"));
        bill.setElectricityUnits(new BigDecimal("25.000"));
        bill.setElectricityRate(new BigDecimal("8.0000"));
        bill.setElectricityCharge(new BigDecimal("200.00"));
        bill.setPreviousDues(new BigDecimal("0.00"));
        bill.setTotalAmount(new BigDecimal("20200.00"));
        bill.setTotalPaid(new BigDecimal("0.00"));

        BillRepository repository = mock(BillRepository.class);
        when(repository.findById(1L)).thenReturn(Optional.of(bill));

        BillPdfService.PdfResult result = new BillPdfService(repository).create(1L);
        assertTrue(result.bytes().length > 1000);

        try (PDDocument document = Loader.loadPDF(result.bytes())) {
            String text = new PDFTextStripper().getText(document);
            assertTrue(text.contains("சென்னை"));
            assertTrue(text.contains("மீனா குமார்"));
        }
    }
}
