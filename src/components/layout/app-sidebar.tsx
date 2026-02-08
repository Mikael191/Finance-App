"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Building2,
  Coins,
  CreditCard,
  Goal,
  LayoutDashboard,
  PiggyBank,
  Receipt,
  Settings,
  Shield,
  Wallet,
} from "lucide-react";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/accounts", label: "Contas", icon: Wallet },
  { href: "/transactions", label: "Transações", icon: Receipt },
  { href: "/budgets", label: "Orçamentos", icon: Building2 },
  { href: "/goals", label: "Metas", icon: Goal },
  { href: "/debts", label: "Dívidas", icon: CreditCard },
  { href: "/investments", label: "Investimentos", icon: Coins },
  { href: "/subscriptions", label: "Assinaturas", icon: PiggyBank },
  { href: "/reports", label: "Relatórios", icon: BarChart3 },
  { href: "/workspace", label: "Workspace", icon: Shield },
  { href: "/settings", label: "Configurações", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full border-r border-slate-200 bg-white/70 p-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/70 lg:w-64">
      <Link href="/dashboard" className="mb-6 flex items-center gap-2 px-2 text-lg font-bold">
        <span className="rounded-md bg-emerald-600 px-2 py-1 text-white">PF</span>
        <span>Personal Finance</span>
      </Link>
      <nav className="space-y-1">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                active && "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-100",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
