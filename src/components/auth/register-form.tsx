"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient, reloadTo } from "@/lib/auth-client";
import { PASSWORD_MIN, authErrorMessage, registerSchema } from "@/lib/auth-schemas";
import { FieldError, FormAlert, PasswordInput } from "./form-bits";

type Values = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: Values) {
    setError(null);
    const { error: authError } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });
    if (authError) {
      setError(authErrorMessage(authError, "register"));
      return;
    }
    reloadTo("/");
  }

  const field = (name: keyof Values) => ({
    "aria-invalid": !!formState.errors[name],
    "aria-describedby": `${name}-error`,
  });

  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-4">
      <FormAlert message={error} />
      <div className="space-y-2">
        <Label htmlFor="name">Imię lub nazwa konta</Label>
        <Input id="name" autoComplete="name" {...field("name")} {...register("name")} />
        <FieldError id="name-error" message={formState.errors.name?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" type="email" autoComplete="email" inputMode="email" {...field("email")} {...register("email")} />
        <FieldError id="email-error" message={formState.errors.email?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Hasło</Label>
        <PasswordInput id="password" autoComplete="new-password" {...field("password")} {...register("password")} />
        <p className="text-xs text-muted-foreground">Minimum {PASSWORD_MIN} znaków. Najlepiej użyj długiej, unikalnej frazy.</p>
        <FieldError id="password-error" message={formState.errors.password?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Powtórz hasło</Label>
        <PasswordInput id="confirmPassword" autoComplete="new-password" {...field("confirmPassword")} {...register("confirmPassword")} />
        <FieldError id="confirmPassword-error" message={formState.errors.confirmPassword?.message} />
      </div>
      <Button type="submit" size="lg" className="h-10 w-full" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? <Loader2 className="animate-spin" /> : <UserPlus />}
        Utwórz konto
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Masz już konto?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Zaloguj się
        </Link>
      </p>
    </form>
  );
}
