import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "customer" | "preferential" | "admin" | "assistant";

/** Administrator and assistant run the shop: they do not buy. */
export const isStaffRole = (role: Role) => role === "admin" || role === "assistant";

export const ROLE_LABEL: Record<Role, string> = {
  customer: "Cliente",
  preferential: "Cliente preferencial",
  admin: "Administradora",
  assistant: "Auxiliar",
};

export const getSessionProfile = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role")
    .eq("id", user.id)
    .single();
  if (!profile) return null;

  return { user, profile: { ...profile, role: profile.role as Role } };
});

export async function requireUser(next: string) {
  const session = await getSessionProfile();
  if (!session) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  return session;
}

export async function requireStaff() {
  const session = await requireUser("/admin");
  if (session.profile.role !== "admin" && session.profile.role !== "assistant")
    redirect("/");
  return session;
}

/** Only the administrator (not the assistant). */
export async function requireAdmin() {
  const session = await requireUser("/admin/ajustes");
  if (session.profile.role !== "admin") redirect("/admin");
  return session;
}
