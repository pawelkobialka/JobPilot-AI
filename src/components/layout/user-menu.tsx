"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, LogOut, Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient, reloadTo } from "@/lib/auth-client";

function initials(name: string | undefined, email: string | undefined) {
  const source = (name || email || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2)).toUpperCase();
}

export function UserMenu() {
  const { data, isPending } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);
  const user = data?.user;

  async function signOut() {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    if (error) {
      setSigningOut(false);
      toast.error("Nie udało się wylogować. Spróbuj ponownie.");
      return;
    }
    // Pełne przeładowanie usuwa z pamięci przeglądarki dane poprzedniego użytkownika.
    reloadTo("/login");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="rounded-full" aria-label="Menu użytkownika" disabled={isPending && !user}>
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-primary ring-1 ring-primary/15">
            {user ? initials(user.name, user.email) : <Loader2 className="size-3.5 animate-spin" />}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="truncate text-sm font-medium text-foreground">{user?.name}</div>
          <div className="truncate text-xs text-muted-foreground">{user?.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings /> Ustawienia konta
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); void signOut(); }} disabled={signingOut} variant="destructive">
          {signingOut ? <Loader2 className="animate-spin" /> : <LogOut />} Wyloguj się
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
