'use client'

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  CheckSquare,
  Video,
  Users,
  Calendar,
  BarChart2,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/goals", label: "My Goals", icon: CheckSquare },
  { href: "/study-room", label: "Study Room", icon: Video },
  { href: "/study-circle", label: "Study Circle", icon: Users },
  { href: "/history", label: "History", icon: Calendar },
  { href: "/analytics", label: "Analytics", icon: BarChart2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function SidebarNav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  if (mobile) {
    const mobileItems = navItems.slice(0, 5);
    return (
      <nav className="flex items-center justify-around px-2 h-16 bg-white border-t-2 border-zinc-900">
        {mobileItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                isActive
                  ? "bg-yellow-200 border-2 border-zinc-900 shadow-[1.5px_1.5px_0px_#000] text-zinc-900"
                  : "text-zinc-600 hover:text-zinc-900"
              )}
            >
              <item.icon className="h-4 w-4" />
              <span className="text-[10px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="flex-1 px-4 py-6 space-y-2">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all",
              isActive
                ? "bg-purple-500 text-white border-2 border-zinc-900 shadow-[3px_3px_0px_0px_#18181B]"
                : "text-zinc-700 hover:bg-zinc-100 hover:border-2 hover:border-zinc-900 border-2 border-transparent"
            )}
          >
            <item.icon className="h-4 w-4 flex-shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
