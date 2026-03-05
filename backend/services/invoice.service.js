import PDFDocument from "pdfkit";

const centsToMoney = (cents) => (Number(cents || 0) / 100).toFixed(2);

export const buildSaleInvoicePdf = (sale, tenantName = "Business") => {
  const doc = new PDFDocument({ margin: 50 });

  doc.fontSize(20).text("Invoice", { align: "left" });
  doc.moveDown(0.5);
  doc.fontSize(11).text(`Business: ${tenantName}`);
  doc.text(`Invoice ID: ${sale._id}`);
  doc.text(`Date: ${new Date(sale.date).toLocaleString()}`);
  doc.moveDown();

  doc.fontSize(12).text("Items", { underline: true });
  doc.moveDown(0.5);

  sale.products.forEach((item) => {
    doc
      .fontSize(10)
      .text(
        `${item.name} (${item.sku})  x${item.quantity}  @ $${centsToMoney(item.unitPriceCents)}  =  $${centsToMoney(
          item.lineTotalCents
        )}`
      );
  });

  doc.moveDown();
  doc.fontSize(12).text(`Total: $${centsToMoney(sale.totalAmountCents)}`, { align: "right" });

  return doc;
};
