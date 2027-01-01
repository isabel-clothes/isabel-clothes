import { describe, expect, it } from "vitest";
import type { PublicSettings } from "@/features/orders/types";
import { buildFaq } from "./faq";

const settings: PublicSettings = {
  reservationHours: 24,
  shippingNearby: 100,
  shippingNationwide: 200,
  weightLimitLb: 20,
  companies: ["Domex", "Vimen Pac", "Caribe Pac"],
  discountPct: 5,
  affiliationThreshold: 3000,
};

describe("buildFaq", () => {
  const faq = buildFaq(settings);
  const answer = (q: string) => faq.find((e) => e.question.includes(q))?.answer ?? "";

  it("uses the configured reservation time", () => {
    expect(answer("reserva mi pieza")).toContain("24 horas");
    expect(buildFaq({ ...settings, reservationHours: 48 })[0].answer).toContain(
      "48 horas",
    );
  });

  it("explains shipping with amounts, companies and the nearby radius", () => {
    const text = answer("envío");
    expect(text).toContain("RD$ 200");
    expect(text).toContain("RD$ 100");
    expect(text).toContain("8 km");
    expect(text).toContain("Domex, Vimen Pac y Caribe Pac");
  });

  it("states the exchange policy without promising refunds", () => {
    expect(answer("cambios")).toContain("no hacemos devoluciones de dinero");
  });

  it("explains affiliation with the threshold and discount", () => {
    const text = answer("preferencial");
    expect(text).toContain("RD$ 3,000");
    expect(text).toContain("5 %");
  });

  it("never includes bank account numbers", () => {
    expect(faq.map((e) => e.answer).join(" ")).not.toMatch(/\d{9,}/);
  });
});
