"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "./logo";
import { NavLinks } from "./nav";
import { UserMenu } from "./user-menu";

function SidebarFooter() {
  return (
    <div className="rounded-xl border bg-card p-3.5">
      <div className="flex items-center gap-2 text-xs font-medium">
        <ShieldCheck className="size-3.5 text-primary" />
        Prywatność danych
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        Pliki CV nie są zapisywane. Przechowujemy tylko tekst i wyniki analiz — lokalnie.
      </p>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar px-4 py-5 lg:flex">
        <Logo className="px-2" />
        <p className="mt-2 px-2 text-xs text-muted-foreground">Twoja kariera. Twoje możliwości. Wsparcie AI.</p>
        <div className="mt-7">
          <NavLinks />
        </div>
        <div className="mt-auto">
          <SidebarFooter />
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Otwórz menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 gap-0 p-4">
              <SheetHeader className="p-0">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <Logo className="px-2" />
              </SheetHeader>
              <div className="mt-6">
                <NavLinks onNavigate={() => setOpen(false)} />
              </div>
              <div className="mt-auto">
                <SidebarFooter />
              </div>
            </SheetContent>
          </Sheet>
          <Logo className="lg:hidden" />
          <div className="ml-auto flex items-center gap-2">
            <Button asChild size="lg" className="shadow-sm shadow-primary/25">
              <Link href="/analysis/new">
                <Plus />
                <span className="hidden sm:inline">Nowa analiza</span>
              </Link>
            </Button>
            <UserMenu />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
