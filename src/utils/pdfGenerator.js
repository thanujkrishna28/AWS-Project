const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { invoicesDir } = require('../config/efs');

/**
 * Generates an Enterprise PDF Invoice and saves it to the EFS shared filesystem.
 */
function generateInvoicePdf(invoiceData) {
  return new Promise((resolve, reject) => {
    try {
      const filename = `${invoiceData.invoice_number}.pdf`;
      const filePath = path.join(invoicesDir, filename);

      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const stream = fs.createWriteStream(filePath);

      doc.pipe(stream);

      // Header Background Accent
      doc.rect(0, 0, 612, 120).fill('#0f172a');

      // Logo & Brand
      doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold').text('GatherGO Enterprise', 50, 45);
      doc.fillColor('#94a3b8').fontSize(10).font('Helvetica').text('Global Venue & Event Architecture', 50, 75);
      doc.fillColor('#ec4899').fontSize(16).text('TAX INVOICE', 450, 45, { align: 'right' });
      doc.fillColor('#ffffff').fontSize(10).text(`#${invoiceData.invoice_number}`, 450, 70, { align: 'right' });

      // Invoice & Client Info
      doc.moveDown(4);
      const startY = 150;
      doc.fillColor('#64748b').fontSize(10).font('Helvetica-Bold').text('BILLED TO:', 50, startY);
      doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text(invoiceData.client_name || 'Valued Corporate Client', 50, startY + 15);
      doc.fillColor('#475569').fontSize(10).font('Helvetica').text(invoiceData.client_email || 'client@enterprise.com', 50, startY + 32);
      if (invoiceData.client_phone) {
        doc.text(invoiceData.client_phone, 50, startY + 47);
      }

      doc.fillColor('#64748b').fontSize(10).font('Helvetica-Bold').text('INVOICE DETAILS:', 380, startY);
      doc.fillColor('#475569').fontSize(10).font('Helvetica').text(`Issue Date: ${new Date().toLocaleDateString('en-IN')}`, 380, startY + 15);
      doc.text(`Booking Ref: #${invoiceData.booking_id}`, 380, startY + 30);
      doc.fillColor('#16a34a').font('Helvetica-Bold').text(`Status: PAID (Confirmed)`, 380, startY + 45);

      // Line Items Table Header
      const tableTop = 240;
      doc.rect(50, tableTop, 512, 28).fill('#f1f5f9');
      doc.fillColor('#1e293b').fontSize(10).font('Helvetica-Bold');
      doc.text('DESCRIPTION', 65, tableTop + 9);
      doc.text('SCHEDULE / DETAILS', 260, tableTop + 9);
      doc.text('AMOUNT (INR)', 450, tableTop + 9, { align: 'right', width: 100 });

      // Table Content
      let rowY = tableTop + 38;
      doc.font('Helvetica').fontSize(10).fillColor('#334155');

      // Venue base
      doc.text(`${invoiceData.venue_name} - Venue Rental`, 65, rowY);
      doc.text(`Check-in: ${invoiceData.checkin_date || 'N/A'}`, 260, rowY);
      doc.text(`₹${Number(invoiceData.base_price).toLocaleString('en-IN')}`, 450, rowY, { align: 'right', width: 100 });

      rowY += 25;
      // Platform Fee
      doc.text('Enterprise Concierge & Service Fee (2%)', 65, rowY);
      doc.text('Standard SLA Coverage', 260, rowY);
      doc.text(`₹${Number(invoiceData.platform_fee).toLocaleString('en-IN')}`, 450, rowY, { align: 'right', width: 100 });

      rowY += 25;
      // Tax
      doc.text('GST & Hospitality Surcharge (18%)', 65, rowY);
      doc.text('Govt Tax Schedule', 260, rowY);
      doc.text(`₹${Number(invoiceData.tax_amount).toLocaleString('en-IN')}`, 450, rowY, { align: 'right', width: 100 });

      // Divider
      rowY += 30;
      doc.strokeColor('#cbd5e1').lineWidth(1).moveTo(50, rowY).lineTo(562, rowY).stroke();

      // Total Box
      rowY += 15;
      doc.rect(340, rowY, 222, 45).fill('#f8fafc');
      doc.strokeColor('#e2e8f0').rect(340, rowY, 222, 45).stroke();
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(12).text('TOTAL PAID:', 355, rowY + 15);
      doc.fillColor('#d53f8c').fontSize(14).text(`₹${Number(invoiceData.total_amount).toLocaleString('en-IN')}`, 440, rowY + 14, { align: 'right', width: 110 });

      // Footer
      doc.fontSize(9).font('Helvetica').fillColor('#94a3b8').text(
        'GatherGO Technologies Inc. | AWS Cloud Deployed Enterprise Platform | Support: enterprise@gathergo.com',
        50,
        740,
        { align: 'center', width: 512 }
      );

      doc.end();

      stream.on('finish', () => {
        resolve({
          filename,
          filePath,
          downloadUrl: `/api/invoices/download/${filename}`
        });
      });

      stream.on('error', (err) => {
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateInvoicePdf };

