package in.rentledger.service;

import in.rentledger.entity.BillStatus;
import in.rentledger.repository.BillRepository;
import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BillPdfService {

    public record PdfResult(byte[] bytes, String unitNumber, String month) {}
    private record FontPair(PDFont regular, PDFont bold) {}
    private record FontRun(PDFont font, String text) {}

    // ── Layout constants ──────────────────────────────────────────────────────
    private static final float PAGE_W      = PDRectangle.A4.getWidth();   // 595.28
    private static final float PAGE_H      = PDRectangle.A4.getHeight();  // 841.89
    private static final float MARGIN_L    = 48f;
    private static final float MARGIN_R    = PAGE_W - 48f;
    private static final float LINE_H      = 22f;
    private static final float TABLE_ROW_H = 24f;

    // ── Header colours (dark navy) ────────────────────────────────────────────
    private static final int[] HEADER_BG  = {26, 26, 46};   // #1a1a2e
    private static final int[] ACCENT     = {230, 180, 60};  // gold accent
    private static final int[] DARK_TEXT  = {33, 37, 41};
    private static final int[] MID_TEXT   = {90, 103, 119};
    private static final int[] LIGHT_BG   = {246, 246, 242};
    private static final int[] TABLE_HEAD = {52, 73, 102};
    private static final int[] PAID_GREEN = {39, 174, 96};

    private final BillRepository billRepository;

    public PdfResult create(Long billId) {
        var bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));
        var unit     = bill.getUnit();
        var property = unit.getProperty();
        var meter    = bill.getMeterReading();

        try (PDDocument doc = new PDDocument();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            FontPair fonts = loadFonts(doc);
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {

                // ── 1. Header bar ─────────────────────────────────────────────
                float headerH = 80f;
                float headerY = PAGE_H - headerH;
                fillRgb(cs, HEADER_BG);
                cs.addRect(0, headerY, PAGE_W, headerH);
                cs.fill();

                // Property name (white, bold, large)
                fillRgb(cs, 255, 255, 255);
                drawText(cs, fonts, true, 18f, MARGIN_L, headerY + 48f, property.getName());

                // Address (white, regular, small)
                fillRgb(cs, 220, 220, 230);
                drawText(cs, fonts, false, 9f, MARGIN_L, headerY + 30f, property.getAddress());

                // "RENT INVOICE" label right-aligned in header
                fillRgb(cs, ACCENT);
                drawTextRight(cs, fonts, true, 11f, MARGIN_R, headerY + 48f, "RENT INVOICE");

                // ── 2. Invoice metadata block (right-aligned) ─────────────────
                float metaY = headerY - 20f;
                DateTimeFormatter monthFmt = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH);
                String billingMonth = bill.getBillingMonth().format(monthFmt);
                String dueDate      = bill.getBillingMonth().withDayOfMonth(
                        bill.getBillingMonth().lengthOfMonth()).format(DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH));
                String invoiceNo    = "INV-" + String.format("%05d", bill.getId());

                fillRgb(cs, MID_TEXT);
                drawTextRight(cs, fonts, false, 9f, MARGIN_R, metaY,        "Invoice No.    " + invoiceNo);
                drawTextRight(cs, fonts, false, 9f, MARGIN_R, metaY - LINE_H, "Billing Month  " + billingMonth);
                drawTextRight(cs, fonts, false, 9f, MARGIN_R, metaY - LINE_H * 2, "Due Date       " + dueDate);

                // ── 3. Tenant info block (left-aligned) ───────────────────────
                float infoY = headerY - 20f;
                fillRgb(cs, DARK_TEXT);
                drawText(cs, fonts, true,  10f, MARGIN_L, infoY,          bill.getTenantName());
                fillRgb(cs, MID_TEXT);
                drawText(cs, fonts, false, 9f,  MARGIN_L, infoY - LINE_H, "Unit: " + unit.getUnitNumber());
                drawText(cs, fonts, false, 9f,  MARGIN_L, infoY - LINE_H * 2, "Phone: " + bill.getTenantPhone());

                // ── 4. Thin accent separator ──────────────────────────────────
                float sepY = headerY - 90f;
                strokeRgb(cs, ACCENT);
                cs.setLineWidth(1.0f);
                cs.moveTo(MARGIN_L, sepY);
                cs.lineTo(MARGIN_R, sepY);
                cs.stroke();

                // ── 5. Line-item table ────────────────────────────────────────
                float tableY = sepY - 16f;

                // Table header row
                fillRgb(cs, TABLE_HEAD);
                cs.addRect(MARGIN_L - 6f, tableY - 6f, PAGE_W - 2 * (MARGIN_L - 6f), TABLE_ROW_H);
                cs.fill();
                fillRgb(cs, 255, 255, 255);
                drawText(cs, fonts,  true, 8.5f, MARGIN_L, tableY + 4f, "DESCRIPTION");
                drawTextRight(cs, fonts, true, 8.5f, MARGIN_R, tableY + 4f, "AMOUNT");

                tableY -= TABLE_ROW_H + 2f;

                // Table rows
                tableY = tableRow(cs, fonts, tableY, "Monthly Rent", bill.getRent(), false);
                tableY = tableRow(cs, fonts, tableY,
                        "Electricity (" + plain(meter.getUnitsConsumed()) + " units \u00d7 \u20b9" + plain(bill.getElectricityRate()) + "/unit)",
                        bill.getElectricityCharge(), false);
                tableY = tableRow(cs, fonts, tableY, "Water Maintenance",   bill.getWaterMaintenance(),   false);
                tableRow(cs, fonts, tableY, "General Maintenance", bill.getGeneralMaintenance(), false);
                tableY -= TABLE_ROW_H;
                if (bill.getPreviousDues().compareTo(BigDecimal.ZERO) > 0) {
                    tableY = tableRow(cs, fonts, tableY, "Previous Dues", bill.getPreviousDues(), false);
                }

                // Separator above total
                strokeRgb(cs, ACCENT);
                cs.setLineWidth(1.2f);
                cs.moveTo(MARGIN_L, tableY - 4f);
                cs.lineTo(MARGIN_R, tableY - 4f);
                cs.stroke();
                tableY -= 20f;

                // Total row (bold, dark)
                fillRgb(cs, HEADER_BG);
                cs.addRect(MARGIN_L - 6f, tableY - 6f, PAGE_W - 2 * (MARGIN_L - 6f), TABLE_ROW_H);
                cs.fill();
                fillRgb(cs, 255, 255, 255);
                drawText(cs,      fonts, true, 11f, MARGIN_L, tableY + 4f, "Total");
                drawTextRight(cs, fonts, true, 11f, MARGIN_R, tableY + 4f, "\u20b9" + fmt(bill.getTotalAmount()));

                tableY -= TABLE_ROW_H + 6f;

                // Payments and balance rows
                fillRgb(cs, MID_TEXT);
                drawText(cs,      fonts, false, 9f, MARGIN_L, tableY, "Payments Recorded");
                drawTextRight(cs, fonts, false, 9f, MARGIN_R, tableY, "\u20b9" + fmt(bill.getTotalPaid()));
                tableY -= LINE_H;

                fillRgb(cs, DARK_TEXT);
                drawText(cs,      fonts, true, 10f, MARGIN_L, tableY, "Balance Due");
                drawTextRight(cs, fonts, true, 10f, MARGIN_R, tableY, "\u20b9" + fmt(bill.getOutstanding()));

                // ── 6. PAID stamp ─────────────────────────────────────────────
                if (bill.getStatus() == BillStatus.PAID) {
                    drawPaidStamp(cs, fonts);
                }

                // ── 7. Footer ─────────────────────────────────────────────────
                float footerY = 55f;
                strokeRgb(cs, 190, 190, 200);
                cs.setLineWidth(0.5f);
                cs.moveTo(MARGIN_L, footerY + 18f);
                cs.lineTo(MARGIN_R, footerY + 18f);
                cs.stroke();

                fillRgb(cs, MID_TEXT);
                String thanks = "Thank you for your payment.";
                float thanksW = textWidth(fonts, false, 9f, thanks);
                drawText(cs, fonts, false, 9f, (PAGE_W - thanksW) / 2f, footerY + 6f, thanks);

                String note = "For queries, please contact your landlord or property manager.";
                float noteW = textWidth(fonts, false, 8f, note);
                fillRgb(cs, 160, 165, 175);
                drawText(cs, fonts, false, 8f, (PAGE_W - noteW) / 2f, footerY - 8f, note);
            }

            doc.save(out);
            return new PdfResult(
                    out.toByteArray(),
                    unit.getUnitNumber(),
                    bill.getBillingMonth().toString().substring(0, 7));

        } catch (IOException ex) {
            throw new IllegalStateException("Could not create the bill PDF.", ex);
        }
    }

    // ── Drawing helpers ───────────────────────────────────────────────────────

    private static float tableRow(PDPageContentStream cs, FontPair fonts,
                                   float y, String label, BigDecimal amount, boolean shade) throws IOException {
        if (shade) {
            fillRgb(cs, LIGHT_BG);
            cs.addRect(MARGIN_L - 6f, y - 5f, PAGE_W - 2 * (MARGIN_L - 6f), TABLE_ROW_H - 2f);
            cs.fill();
        }
        fillRgb(cs, DARK_TEXT);
        drawText(cs,      fonts, false, 9.5f, MARGIN_L, y + 4f, label);
        drawTextRight(cs, fonts, false, 9.5f, MARGIN_R, y + 4f, "\u20b9" + fmt(amount));
        return y - TABLE_ROW_H;
    }

    /** Draws a green "PAID" box stamp in the lower-right quadrant of the page. */
    private static void drawPaidStamp(PDPageContentStream cs, FontPair fonts) throws IOException {
        float boxW = 110f;
        float boxH = 36f;
        float boxX = MARGIN_R - boxW;
        float boxY = PAGE_H / 2f - 60f;

        // Filled green rectangle
        fillRgb(cs, PAID_GREEN);
        cs.addRect(boxX, boxY, boxW, boxH);
        cs.fill();

        // White border inside
        strokeRgb(cs, 255, 255, 255);
        cs.setLineWidth(1.5f);
        cs.addRect(boxX + 3f, boxY + 3f, boxW - 6f, boxH - 6f);
        cs.stroke();

        // "PAID" label centred inside the box
        fillRgb(cs, 255, 255, 255);
        float labelW = textWidth(fonts, true, 20f, "PAID");
        drawText(cs, fonts, true, 20f, boxX + (boxW - labelW) / 2f, boxY + 9f, "PAID");
    }

    private static void drawText(PDPageContentStream cs, FontPair fonts, boolean bold,
                                  float size, float x, float y, String text) throws IOException {
        cs.beginText();
        cs.newLineAtOffset(x, y);
        for (FontRun run : fontRuns(fonts, bold, text)) {
            cs.setFont(run.font(), size);
            cs.showText(run.text());
        }
        cs.endText();
    }

    private static void drawTextRight(PDPageContentStream cs, FontPair fonts, boolean bold,
                                       float size, float rightEdge, float y, String text) throws IOException {
        float w = textWidth(fonts, bold, size, text);
        drawText(cs, fonts, bold, size, rightEdge - w, y, text);
    }

    private static float textWidth(FontPair fonts, boolean bold, float size, String text) throws IOException {
        float total = 0f;
        for (FontRun run : fontRuns(fonts, bold, text)) {
            total += run.font().getStringWidth(run.text()) / 1000f * size;
        }
        return total;
    }

    /** Split text into runs, switching font when a Tamil codepoint is encountered. */
    private static List<FontRun> fontRuns(FontPair fonts, boolean bold, String text) {
        List<FontRun> runs = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        PDFont currentFont = null;

        for (int i = 0; i < text.length(); ) {
            int cp = text.codePointAt(i);
            PDFont next = isTamil(cp)
                    ? (bold ? fonts.bold() : fonts.regular())   // NotoSans covers Tamil too
                    : (bold ? fonts.bold() : fonts.regular());
            if (currentFont != null && currentFont != next) {
                runs.add(new FontRun(currentFont, current.toString()));
                current.setLength(0);
            }
            currentFont = next;
            current.appendCodePoint(cp);
            i += Character.charCount(cp);
        }
        if (currentFont != null && !current.isEmpty()) {
            runs.add(new FontRun(currentFont, current.toString()));
        }
        return runs;
    }

    private static boolean isTamil(int cp) {
        return cp >= 0x0B80 && cp <= 0x0BFF;
    }

    // ── Font loading ──────────────────────────────────────────────────────────

    private static FontPair loadFonts(PDDocument doc) throws IOException {
        return new FontPair(
                loadFont(doc, "NotoSans-Regular.ttf"),
                loadFont(doc, "NotoSans-Bold.ttf"));
    }

    private static PDType0Font loadFont(PDDocument doc, String name) throws IOException {
        try (InputStream is = BillPdfService.class.getResourceAsStream("/fonts/" + name)) {
            if (is == null) throw new IOException("Bundled PDF font not found: " + name);
            return PDType0Font.load(doc, is);
        }
    }

    // ── Colour helpers ────────────────────────────────────────────────────────

    private static void fillRgb(PDPageContentStream cs, int[] rgb) throws IOException {
        cs.setNonStrokingColor(rgb[0] / 255f, rgb[1] / 255f, rgb[2] / 255f);
    }

    private static void fillRgb(PDPageContentStream cs, int r, int g, int b) throws IOException {
        cs.setNonStrokingColor(r / 255f, g / 255f, b / 255f);
    }

    private static void strokeRgb(PDPageContentStream cs, int[] rgb) throws IOException {
        cs.setStrokingColor(rgb[0] / 255f, rgb[1] / 255f, rgb[2] / 255f);
    }

    private static void strokeRgb(PDPageContentStream cs, int r, int g, int b) throws IOException {
        cs.setStrokingColor(r / 255f, g / 255f, b / 255f);
    }

    // ── Number formatting ─────────────────────────────────────────────────────

    private static String fmt(BigDecimal value) {
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"));
        nf.setMinimumFractionDigits(2);
        nf.setMaximumFractionDigits(2);
        return nf.format(value);
    }

    /** Plain decimal string without trailing zeros, used for meter readings. */
    private static String plain(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }
}
