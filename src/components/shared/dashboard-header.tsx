'use client'

import { useRouter } from "next/navigation";
import { logout } from "@/actions/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials, formatDate } from "@/lib/utils";
import { LogOut, Settings, User } from "lucide-react";
import { LeaveCircleButton } from "@/components/shared/leave-circle-button";

interface DashboardHeaderProps {
  userFullName: string;
  userId: string;
}

export function DashboardHeader({ userFullName }: DashboardHeaderProps) {
  const router = useRouter();
  const today = new Date();
  const dateStr = formatDate(today.toISOString(), "EEEE, MMMM d, yyyy");

  const hour = today.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <header className="sticky top-0 z-30 border-b-2 border-zinc-900 bg-white h-18 flex items-center px-4 sm:px-6 lg:px-8 justify-between">
      {/* Mobile logo */}
      <div className="lg:hidden flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-purple-500 border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] flex items-center justify-center text-white font-black text-[11px] tracking-tight">
          SR
        </div>
        <span className="font-black text-lg">StudyRoom</span>
      </div>

      <div className="hidden sm:block">
        <p className="text-xs font-bold text-zinc-500">{dateStr}</p>
        <p className="text-sm font-black text-zinc-900">
          {greeting}, <span className="underline decoration-yellow-400 decoration-2">{userFullName.split(" ")[0]}</span> 👋
        </p>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger className="relative h-10 w-10 rounded-xl p-0 flex items-center justify-center outline-none cursor-pointer border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all">
          <Avatar className="h-full w-full rounded-lg">
            <AvatarFallback className="text-white text-xs font-black bg-purple-600">
              {getInitials(userFullName)}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 paper-box p-1.5 bg-white border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B]">
          <div className="px-3 py-2 border-b border-zinc-200">
            <p className="text-xs font-black text-zinc-900 truncate">{userFullName}</p>
            <p className="text-[10px] font-bold text-purple-700">StudyRoom Member</p>
          </div>
          <DropdownMenuItem
            onClick={() => router.push('/profile')}
            className="cursor-pointer font-bold text-xs p-2 rounded-lg hover:bg-yellow-100 flex items-center gap-2"
          >
            <User className="h-4 w-4 text-zinc-700" /> Profile
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => router.push('/settings')}
            className="cursor-pointer font-bold text-xs p-2 rounded-lg hover:bg-yellow-100 flex items-center gap-2"
          >
            <Settings className="h-4 w-4 text-zinc-700" /> Group Settings
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer p-0" onSelect={(e) => e.preventDefault()}>
            <LeaveCircleButton variant="dropdown" />
          </DropdownMenuItem>
          <DropdownMenuSeparator className="border-t border-zinc-200" />
          <form action={logout}>
            <DropdownMenuItem variant="destructive" className="cursor-pointer p-0">
              <button
                type="submit"
                className="w-full flex items-center gap-2 text-left font-bold text-xs text-rose-600 p-2 hover:bg-rose-50 rounded-lg"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </DropdownMenuItem>
          </form>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
