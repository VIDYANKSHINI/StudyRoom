import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/shared/sidebar-nav";
import { DashboardHeader } from "@/components/shared/dashboard-header";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check if user is in a group
  const { data: member } = await supabase
    .from("group_members")
    .select("group_id, role")
    .eq("user_id", user.id)
    .single();

  if (!member) {
    redirect("/group");
  }

  // Get profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Get group
  const { data: group } = await supabase
    .from("groups")
    .select("name, invite_code")
    .eq("id", member.group_id)
    .single();

  return (
    <div className="min-h-screen bg-[#F8F8F5] text-zinc-900 flex selection:bg-yellow-200">
      {/* Sidebar - desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r-2 border-zinc-900 bg-white z-40">
        <div className="flex items-center gap-3 px-6 h-18 border-b-2 border-zinc-900">
          <div className="w-9 h-9 rounded-xl bg-purple-500 border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] flex items-center justify-center text-white font-black text-xs tracking-tight flex-shrink-0">
            SR
          </div>
          <div className="min-w-0">
            <span className="font-black text-lg block leading-none">StudyRoom</span>
            {group && (
              <span className="text-[11px] font-bold text-purple-700 truncate block mt-0.5">
                {group.name}
              </span>
            )}
          </div>
        </div>
        <SidebarNav />
      </aside>

      {/* Main content area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        <DashboardHeader
          userFullName={profile?.full_name || user.email || "User"}
          userId={user.id}
        />
        <main className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 flex-1">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50">
        <SidebarNav mobile />
      </div>
    </div>
  );
}
