"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { History, LayoutDashboard, Settings, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analysis/new", label: "Nowa analiza", icon: Sparkles },
  { href: "/history", label: "Historia analiz", icon: History },
  { href: "/settings", label: "Ustawienia", icon: Settings },
] as const;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  if (href === "/history") return pathname.startsWith("/history") || (pathname.startsWith("/analysis/") && pathname !== "/analysis/new");
  return pathname.startsWith(href);
}

type Props = { onNavigate?: () => void };

function NavList({ pathname, onNavigate }: Props & { pathname: string | null }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Nawigacja główna">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/75 hover:bg-muted hover:text-sidebar-foreground",
            )}
          >
            <Icon className={cn("size-4 transition-colors", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveNav(props: Props) {
  return <NavList pathname={usePathname()} {...props} />;
}

/** Ścieżka jest znana dopiero w czasie żądania — statyczna powłoka renderuje menu bez zaznaczenia. */
export function NavLinks(props: Props) {
  return (
    <Suspense fallback={<NavList pathname={null} {...props} />}>
      <ActiveNav {...props} />
    </Suspense>
  );
}
