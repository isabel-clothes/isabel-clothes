import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { discountText, type DiscountKind } from "@/features/orders/discount";

export type ReceiptInput = {
  orderNumber: number;
  createdAt: Date;
  paidAt: Date | null;
  customerName: string;
  customerPhone: string;
  delivery: "pickup" | "shipping";
  shippingCompany: string | null;
  shippingAddress: string | null;
  lines: { title: string; size: string | null; quantity: number; unitPrice: number }[];
  subtotal: number;
  discountPct: number;
  discountKind?: DiscountKind | null;
  discountLabel?: string | null;
  discountAmount: number;
  shippingCost: number;
  total: number;
  store: { name: string; location: string; whatsapp: string };
  logoPng?: Uint8Array | null;
};

const PAGE = { width: 612, height: 792, margin: 48 } as const; // US Letter
const COLOR = {
  brand: rgb(0.42, 0.165, 0.62),
  ink: rgb(0.09, 0.09, 0.12),
  muted: rgb(0.29, 0.29, 0.35),
  line: rgb(0.85, 0.8, 0.9),
  tint: rgb(0.953, 0.914, 0.98),
  white: rgb(1, 1, 1),
};
const COL = {
  desc: PAGE.margin,
  qty: 350,
  price: 452,
  amount: PAGE.width - PAGE.margin,
} as const; // right edges except desc

export const money = (value: number) =>
  `RD$ ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const dateText = (value: Date) =>
  new Intl.DateTimeFormat("es-DO", {
    dateStyle: "medium",
    timeZone: "America/Santo_Domingo",
  }).format(value);

/** Standard PDF fonts only cover WinAnsi: anything else (emoji, odd spaces) becomes "?" instead of crashing. */
export function sanitize(text: string, allowed: Set<number>): string {
  return [...text.replace(/[\s\u00A0\u202F\u2009]+/g, " ")]
    .map((char) => (allowed.has(char.codePointAt(0)!) ? char : "?"))
    .join("");
}

export function wrapText(
  text: string,
  widthOf: (s: string) => number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let current = "";
  const push = () => {
    if (current) lines.push(current);
    current = "";
  };
  for (const word of text.split(" ").filter(Boolean)) {
    let piece = word;
    // A single word wider than the column is cut by characters.
    while (widthOf(piece) > maxWidth && piece.length > 1) {
      let cut = piece.length - 1;
      while (cut > 1 && widthOf(piece.slice(0, cut)) > maxWidth) cut -= 1;
      push();
      lines.push(piece.slice(0, cut));
      piece = piece.slice(cut);
    }
    const candidate = current ? `${current} ${piece}` : piece;
    if (widthOf(candidate) <= maxWidth) current = candidate;
    else {
      push();
      current = piece;
    }
  }
  push();
  return lines.length > 0 ? lines : [""];
}

export async function buildReceiptPdf(input: ReceiptInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Recibo de pago ${input.orderNumber} - ${input.store.name}`);
  pdf.setProducer(input.store.name);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const allowed = new Set(regular.getCharacterSet());
  const clean = (text: string) => sanitize(text, allowed);

  let logo: Awaited<ReturnType<typeof pdf.embedPng>> | null = null;
  if (input.logoPng) {
    try {
      logo = await pdf.embedPng(input.logoPng);
    } catch {
      logo = null; // a broken logo file must never block the receipt
    }
  }

  let page: PDFPage = pdf.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - PAGE.margin;

  const text = (
    value: string,
    x: number,
    yy: number,
    size: number,
    font: PDFFont = regular,
    color = COLOR.ink,
  ) => page.drawText(clean(value), { x, y: yy, size, font, color });
  const textRight = (
    value: string,
    right: number,
    yy: number,
    size: number,
    font: PDFFont = regular,
    color = COLOR.ink,
  ) => {
    const safe = clean(value);
    page.drawText(safe, {
      x: right - font.widthOfTextAtSize(safe, size),
      y: yy,
      size,
      font,
      color,
    });
  };

  // ---- Header
  if (logo) {
    const width = 120;
    const height = (logo.height / logo.width) * width;
    page.drawImage(logo, { x: PAGE.margin, y: y - height, width, height });
    y -= height + 6;
  } else {
    text(input.store.name, PAGE.margin, y - 22, 22, bold, COLOR.brand);
    y -= 34;
  }
  text(input.store.location, PAGE.margin, y - 10, 9, regular, COLOR.muted);
  text(`WhatsApp ${input.store.whatsapp}`, PAGE.margin, y - 22, 9, regular, COLOR.muted);

  const top = PAGE.height - PAGE.margin;
  textRight("RECIBO DE PAGO", PAGE.width - PAGE.margin, top - 16, 16, bold, COLOR.brand);
  textRight(`N.º ${input.orderNumber}`, PAGE.width - PAGE.margin, top - 34, 11, bold);
  textRight(
    `Pedido: ${dateText(input.createdAt)}`,
    PAGE.width - PAGE.margin,
    top - 50,
    9,
    regular,
    COLOR.muted,
  );
  if (input.paidAt)
    textRight(
      `Pagado: ${dateText(input.paidAt)}`,
      PAGE.width - PAGE.margin,
      top - 62,
      9,
      regular,
      COLOR.muted,
    );

  y -= 46;
  page.drawLine({
    start: { x: PAGE.margin, y },
    end: { x: PAGE.width - PAGE.margin, y },
    thickness: 1,
    color: COLOR.line,
  });
  y -= 22;

  // ---- Customer and delivery
  text("CLIENTE", PAGE.margin, y, 8, bold, COLOR.muted);
  text("ENTREGA", 320, y, 8, bold, COLOR.muted);
  y -= 14;
  text(input.customerName, PAGE.margin, y, 11, bold);
  text(input.customerPhone, PAGE.margin, y - 14, 10, regular, COLOR.muted);
  const deliveryLines =
    input.delivery === "pickup"
      ? ["Recoge en la tienda"]
      : wrapText(
          clean(
            `Envío por ${input.shippingCompany ?? ""}: ${input.shippingAddress ?? ""}`,
          ),
          (s) => regular.widthOfTextAtSize(s, 10),
          PAGE.width - PAGE.margin - 320,
        );
  deliveryLines.slice(0, 4).forEach((line, index) => text(line, 320, y - index * 14, 10));
  y -= Math.max(34, Math.min(deliveryLines.length, 4) * 14 + 6) + 14;

  // ---- Table
  const drawTableHeader = () => {
    page.drawRectangle({
      x: PAGE.margin,
      y: y - 6,
      width: PAGE.width - PAGE.margin * 2,
      height: 22,
      color: COLOR.brand,
    });
    text("Descripción", COL.desc + 8, y, 9, bold, COLOR.white);
    textRight("Cant.", COL.qty, y, 9, bold, COLOR.white);
    textRight("Precio", COL.price, y, 9, bold, COLOR.white);
    textRight("Importe", COL.amount - 8, y, 9, bold, COLOR.white);
    y -= 26;
  };
  drawTableHeader();

  const descWidth = COL.qty - 70 - COL.desc - 8;
  for (const line of input.lines) {
    const label = clean(`${line.title}${line.size ? ` · Talla ${line.size}` : ""}`);
    const wrapped = wrapText(label, (s) => regular.widthOfTextAtSize(s, 10), descWidth);
    const rowHeight = wrapped.length * 13 + 8;
    if (y - rowHeight < 190) {
      page = pdf.addPage([PAGE.width, PAGE.height]);
      y = PAGE.height - PAGE.margin - 10;
      drawTableHeader();
    }
    wrapped.forEach((piece, index) => text(piece, COL.desc + 8, y - index * 13, 10));
    textRight(String(line.quantity), COL.qty, y, 10);
    textRight(money(line.unitPrice), COL.price, y, 10);
    textRight(money(line.unitPrice * line.quantity), COL.amount - 8, y, 10);
    y -= rowHeight;
    page.drawLine({
      start: { x: PAGE.margin, y: y + 8 },
      end: { x: PAGE.width - PAGE.margin, y: y + 8 },
      thickness: 0.5,
      color: COLOR.line,
    });
  }

  // ---- Totals
  if (y < 190) {
    page = pdf.addPage([PAGE.width, PAGE.height]);
    y = PAGE.height - PAGE.margin - 10;
  }
  y -= 10;
  const label = 380;
  const totalRow = (name: string, value: string, strong = false) => {
    text(
      name,
      label,
      y,
      strong ? 12 : 10,
      strong ? bold : regular,
      strong ? COLOR.brand : COLOR.ink,
    );
    textRight(
      value,
      COL.amount - 8,
      y,
      strong ? 12 : 10,
      strong ? bold : regular,
      strong ? COLOR.brand : COLOR.ink,
    );
    y -= strong ? 20 : 16;
  };
  totalRow("Subtotal", money(input.subtotal));
  if (input.discountAmount > 0)
    totalRow(
      discountText(input.discountKind, input.discountLabel, input.discountPct),
      `- ${money(input.discountAmount)}`,
    );
  totalRow("Envío", input.delivery === "pickup" ? "Gratis" : money(input.shippingCost));
  page.drawLine({
    start: { x: label, y: y + 12 },
    end: { x: COL.amount - 8, y: y + 12 },
    thickness: 1,
    color: COLOR.brand,
  });
  y -= 2;
  totalRow("TOTAL", money(input.total), true);

  y -= 10;
  if (input.paidAt)
    text(
      `Pago recibido por depósito o transferencia el ${dateText(input.paidAt)}.`,
      PAGE.margin,
      y,
      9,
      regular,
      COLOR.muted,
    );

  // ---- Footer on every page
  const pages = pdf.getPages();
  pages.forEach((p, index) => {
    const note = clean(
      "Documento emitido por la tienda. No es un comprobante fiscal (sin NCF).",
    );
    p.drawText(note, {
      x: PAGE.margin,
      y: 40,
      size: 8,
      font: regular,
      color: COLOR.muted,
    });
    const thanks = clean(`Gracias por tu compra en ${input.store.name}`);
    p.drawText(thanks, {
      x: PAGE.margin,
      y: 28,
      size: 8,
      font: bold,
      color: COLOR.brand,
    });
    const pageLabel = `Página ${index + 1} de ${pages.length}`;
    p.drawText(pageLabel, {
      x: PAGE.width - PAGE.margin - regular.widthOfTextAtSize(pageLabel, 8),
      y: 28,
      size: 8,
      font: regular,
      color: COLOR.muted,
    });
  });

  return pdf.save();
}
