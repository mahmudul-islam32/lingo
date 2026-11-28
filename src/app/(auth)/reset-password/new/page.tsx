import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { accountsEnabled } from "@/lib/supabase";
import { NewPasswordRoute } from "./NewPasswordRoute";

export const metadata: Metadata = { title: "Set a new password" };

/** `/reset-password/new` (PLT-012), opened by the recovery link through `/auth/callback`. */
export default function NewPasswordPage() {
  if (!accountsEnabled()) redirect("/");
  return <NewPasswordRoute />;
}
