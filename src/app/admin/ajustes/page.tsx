import type { Metadata } from "next";
import { SettingsForm } from "@/features/orders/components/settings-form";
import { getAllSettings } from "@/features/orders/queries";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Ajustes · Panel Isabel Clothes" };

type Bank = {
  bank?: string;
  account_type?: string;
  account_number?: string;
  holder?: string;
};

export default async function SettingsPage() {
  await requireAdmin();
  const settings = await getAllSettings();
  const bank = (settings.get("bank_details") ?? {}) as Bank;
  const text = (key: string, fallback: string) => String(settings.get(key) ?? fallback);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-6">
      <h1 className="font-serif text-3xl">Ajustes</h1>
      <SettingsForm
        defaults={{
          bank: bank.bank ?? "",
          accountType: bank.account_type ?? "",
          accountNumber: bank.account_number ?? "",
          holder: bank.holder ?? "",
          reservationHours: text("reservation_hours", "24"),
          shippingNationwide: text("shipping_nationwide", "200"),
          shippingNearby: text("shipping_nearby", "100"),
          weightLimitLb: text("shipping_weight_limit_lb", "20"),
          discountPct: text("preferential_discount_pct", "5"),
          affiliationThreshold: text("affiliation_threshold", "3000"),
        }}
      />
    </main>
  );
}
