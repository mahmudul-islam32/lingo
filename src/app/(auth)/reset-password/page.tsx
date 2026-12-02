import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordScreen } from "@/features/auth";
import { accountsEnabled } from "@/lib/supabase";

export const metadata: Metadata = { title: "Reset your password" };

/** `/reset-password` (PLT-012). Without the accounts flag it redirects to Learn. */
export default function ResetPasswordPage() {
  if (!accountsEnabled()) redirect("/");
  return <ResetPasswordScreen />;
}
