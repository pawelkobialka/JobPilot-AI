"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert, PasswordInput } from "@/components/auth/form-bits";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, changePasswordSchema } from "@/lib/auth-schemas";

type Values = z.infer<typeof changePasswordSchema>;

export function ChangePasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState, reset } = useForm<Values>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: Values) {
    setError(null);
    const { error: authError } = await authClient.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      revokeOtherSessions: true,
    });
    if (authError) {
      setError(authErrorMessage(authError, "changePassword"));
      return;
    }
    reset();
    toast.success("Hasło zostało zmienione. Wylogowano pozostałe sesje.");
  }

  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-3">
      <FormAlert message={error} />
      <div className="space-y-1.5">
        <Label htmlFor="currentPassword">Obecne hasło</Label>
        <PasswordInput id="currentPassword" autoComplete="current-password" aria-invalid={!!formState.errors.currentPassword} aria-describedby="currentPassword-error" {...register("currentPassword")} />
        <FieldError id="currentPassword-error" message={formState.errors.currentPassword?.message} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="newPassword">Nowe hasło</Label>
          <PasswordInput id="newPassword" autoComplete="new-password" aria-invalid={!!formState.errors.newPassword} aria-describedby="newPassword-error" {...register("newPassword")} />
          <FieldError id="newPassword-error" message={formState.errors.newPassword?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmNewPassword">Powtórz nowe hasło</Label>
          <PasswordInput id="confirmNewPassword" autoComplete="new-password" aria-invalid={!!formState.errors.confirmPassword} aria-describedby="confirmNewPassword-error" {...register("confirmPassword")} />
          <FieldError id="confirmNewPassword-error" message={formState.errors.confirmPassword?.message} />
        </div>
      </div>
      <Button type="submit" variant="outline" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? <Loader2 className="animate-spin" /> : <KeyRound />}
        Zmień hasło
      </Button>
    </form>
  );
}
