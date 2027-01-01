import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildReceiptPdf, money, sanitize, wrapText, type ReceiptInput } from "./pdf";

const base: ReceiptInput = {
  orderNumber: 1001,
  createdAt: new Date("2026-01-10T15:00:00Z"),
  paidAt: new Date("2026-01-11T15:00:00Z"),
  customerName: "Ana Pérez",
  customerPhone: "8095550101",
  delivery: "shipping",
  shippingCompany: "Domex",
  shippingAddress: "Calle 1, Sabaneta del Caño, Nagua",
  lines: [{ title: "Blusa floreada", size: "M", quantity: 1, unitPrice: 1200 }],
  subtotal: 1200,
  discountPct: 5,
  discountAmount: 60,
  shippingCost: 200,
  total: 1340,
  store: {
    name: "Isabel Clothes",
    location: "Sabaneta del Caño, Nagua",
    whatsapp: "849-918-3695",
  },
};

describe("money", () => {
  it("always shows two decimals", () => {
    expect(money(1200)).toBe("RD$ 1,200.00");
  });
});

describe("wrapText", () => {
  const width = (s: string) => s.length * 5;
  it("wraps on words", () => {
    expect(wrapText("uno dos tres cuatro", width, 50)).toEqual([
      "uno dos",
      "tres",
      "cuatro",
    ]);
  });
  it("cuts words that do not fit", () => {
    const lines = wrapText("abcdefghijklmnopqrstuvwxyz", width, 50);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.every((l) => l.length * 5 <= 50)).toBe(true);
  });
});

describe("sanitize", () => {
  it("replaces characters the PDF font cannot draw", () => {
    const allowed = new Set([..."abc "].map((c) => c.codePointAt(0)!));
    expect(sanitize("a😀b\nc", allowed)).toBe("a?b c");
  });
});

describe("buildReceiptPdf", () => {
  it("builds a one-page receipt, even with emoji in a title", async () => {
    const bytes = await buildReceiptPdf({
      ...base,
      lines: [{ ...base.lines[0], title: "Blusa 😀 ñandú áéíóú" }],
    });
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  });
  it("builds a receipt for an order with an offer or coupon discount", async () => {
    for (const [discountKind, discountLabel] of [
      ["offer", "Rebajas de enero"],
      ["coupon", "BIENVENIDA"],
    ] as const) {
      const bytes = await buildReceiptPdf({ ...base, discountKind, discountLabel });
      expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
    }
  });
  it("adds pages when there are many lines", async () => {
    const lines = Array.from({ length: 45 }, (_, i) => ({
      title: `Pieza número ${i + 1}`,
      size: "S",
      quantity: 1,
      unitPrice: 100,
    }));
    const bytes = await buildReceiptPdf({
      ...base,
      lines,
      subtotal: 4500,
      discountAmount: 0,
      discountPct: 0,
      total: 4700,
    });
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
  });
});
