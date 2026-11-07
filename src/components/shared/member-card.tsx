import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RemoveMemberButton } from "@/components/shared/remove-member-button";
import { getInitials, formatDuration, formatRelativeTime } from "@/lib/utils";
import { Clock, CheckSquare } from "lucide-react";

interface MemberCardProps {
  fullName: string;
  avatarUrl?: string | null;
  studyStatus: "studying" | "paused" | "not_started" | "completed";
  todaySeconds: number;
  completedTasks: number;
  totalTasks: number;
  lastActivity?: string | null;
  isCurrentUser?: boolean;
  memberUserId?: string;
  canRemove?: boolean;
}

const statusConfig = {
  studying: {
    bg: "bg-emerald-200",
    text: "text-zinc-900",
    label: "● Studying Now",
    dot: "bg-emerald-500 animate-pulse",
  },
  paused: {
    bg: "bg-amber-200",
    text: "text-zinc-900",
    label: "⏸ On Break",
    dot: "bg-amber-500",
  },
  not_started: {
    bg: "bg-zinc-200",
    text: "text-zinc-700",
    label: "Not Started",
    dot: "bg-zinc-400",
  },
  completed: {
    bg: "bg-purple-200",
    text: "text-purple-900",
    label: "✓ Done for Today",
    dot: "bg-purple-500",
  },
};

export function MemberCard({
  fullName,
  studyStatus,
  todaySeconds,
  completedTasks,
  totalTasks,
  lastActivity,
  isCurrentUser = false,
  memberUserId,
  canRemove = false,
}: MemberCardProps) {
  const config = statusConfig[studyStatus];
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div
      className={`paper-box p-5 bg-white relative transition-all ${
        isCurrentUser ? "ring-4 ring-purple-300 shadow-[5px_5px_0px_0px_#18181B]" : ""
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative flex-shrink-0">
            <Avatar className="h-12 w-12 border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
              <AvatarFallback
                className="text-white font-black text-sm"
                style={{ background: isCurrentUser ? "#7C3AED" : "#18181B" }}
              >
                {getInitials(fullName)}
              </AvatarFallback>
            </Avatar>
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-zinc-900 ${config.dot}`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="font-black text-sm text-zinc-900 truncate">{fullName}</p>
              {isCurrentUser && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 bg-purple-200 border border-zinc-900 rounded">
                  YOU
                </span>
              )}
            </div>
            <div className="mt-1">
              <span
                className={`paper-badge text-[10px] ${config.bg} ${config.text}`}
              >
                {config.label}
              </span>
            </div>
          </div>
        </div>

        {canRemove && memberUserId && !isCurrentUser && (
          <div className="flex-shrink-0">
            <RemoveMemberButton memberUserId={memberUserId} memberName={fullName} />
          </div>
        )}
      </div>

      {/* Stats Inset Blocks */}
      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <div className="bg-[#F8F8F5] border-2 border-zinc-900 rounded-xl p-2.5 shadow-[2px_2px_0px_rgba(0,0,0,0.06)]">
          <div className="flex items-center gap-1 text-zinc-500 mb-0.5">
            <Clock className="h-3 w-3" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Today</span>
          </div>
          <p className="font-black text-sm font-mono text-zinc-900">
            {formatDuration(todaySeconds)}
          </p>
        </div>
        <div className="bg-[#F8F8F5] border-2 border-zinc-900 rounded-xl p-2.5 shadow-[2px_2px_0px_rgba(0,0,0,0.06)]">
          <div className="flex items-center gap-1 text-zinc-500 mb-0.5">
            <CheckSquare className="h-3 w-3" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Tasks</span>
          </div>
          <p className="font-black text-sm font-mono text-zinc-900">
            {completedTasks}/{totalTasks}
          </p>
        </div>
      </div>

      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-bold text-zinc-600">
          <span>Goal Progress</span>
          <span className="text-zinc-900 font-mono">{progress}%</span>
        </div>
        <div className="w-full bg-[#F1F1EB] h-2.5 rounded-full border-2 border-zinc-900 overflow-hidden">
          <div
            className="h-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {lastActivity && (
        <p className="text-[10px] font-semibold text-zinc-500 mt-3 pt-2 border-t border-zinc-200">
          Last active {formatRelativeTime(lastActivity)}
        </p>
      )}
    </div>
  );
}
