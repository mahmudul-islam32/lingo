"use client";

import { useToast } from "@/components/ui";
import { NewPasswordScreen } from "@/features/auth";
import { queueFlashToast } from "../../../_shell/flash-toast";

/** Learn shows "Your password has been changed." as a toast after the redirect (PLT-012 AC 4). */
export function NewPasswordRoute() {
  const toast = useToast();
  return (
    <NewPasswordScreen
      onChanged={(message) => queueFlashToast(message, (title) => toast.show({ title }))}
    />
  );
}
