"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient, reloadTo } from "@/lib/auth-client";
import { authErrorMessage, loginSchema, safeRedirectPath } from "@/lib/auth-schemas";
import { FieldError, FormAlert, PasswordInput } from "./form-bits";

type Values = z.infer<typeof loginSchema>;

export function LoginForm({ next }: { next?: string }) {
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: Values) {
    setError(null);
    const { error: authError } = await authClient.signIn.email({ email: values.email, password: values.password });
    if (authError) {
      setError(authErrorMessage(authError, "login"));
      return;
    }
    // Pełne przeładowanie czyści pamięć podręczną routera po zmianie użytkownika.
    reloadTo(safeRedirectPath(next));
  }

  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-4">
      <FormAlert message={error} />
      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={!!formState.errors.email}
          aria-describedby="email-error"
          {...register("email")}
        />
        <FieldError id="email-error" message={formState.errors.email?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Hasło</Label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          aria-invalid={!!formState.errors.password}
          aria-describedby="password-error"
          {...register("password")}
        />
        <FieldError id="password-error" message={formState.errors.password?.message} />
      </div>
      <Button type="submit" size="lg" className="h-10 w-full" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? <Loader2 className="animate-spin" /> : <LogIn />}
        Zaloguj się
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Nie masz konta?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Zarejestruj się
        </Link>
      </p>
    </form>
  );
}
