import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Users,
  Timer,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Zap,
  Target,
  ShieldCheck,
  Video,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8F8F5] text-zinc-900 selection:bg-yellow-200 selection:text-zinc-900">
      {/* Top Navbar */}
      <nav className="border-b-2 border-zinc-900 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500 border-2 border-zinc-900 shadow-[3px_3px_0px_0px_#18181B] flex items-center justify-center text-white font-black text-base tracking-tight">
              SR
            </div>
            <div>
              <span className="font-black text-2xl tracking-tight block leading-none">
                StudyRoom
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
                Group Study Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <button className="px-4 py-2 rounded-xl text-sm font-bold border-2 border-zinc-900 bg-white hover:bg-zinc-100 shadow-[2px_2px_0px_0px_#18181B] transition-all active:translate-x-[1px] active:translate-y-[1px] active:shadow-none">
                Sign In
              </button>
            </Link>
            <Link href="/signup">
              <button className="px-5 py-2 rounded-xl text-sm font-bold border-2 border-zinc-900 bg-purple-500 text-white hover:bg-purple-600 shadow-[3px_3px_0px_0px_#18181B] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none flex items-center gap-1.5">
                Get Started <ArrowRight className="h-4 w-4" />
              </button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 px-4 sm:px-6 lg:px-8 border-b-2 border-zinc-900 bg-[#F8F8F5]">
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 paper-grid opacity-60 pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          {/* Top Sticker Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border-2 border-zinc-900 bg-yellow-200 shadow-[3px_3px_0px_0px_#18181B] text-xs font-black uppercase tracking-wider mb-8">
            <Sparkles className="h-4 w-4 fill-current text-zinc-900" />
            <span>Private Study Room for Your Group of Friends</span>
          </div>

          {/* Big Punchy Headline */}
          <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black tracking-tight leading-[1.05] mb-6">
            Different paths. <br />
            <span className="inline-block relative">
              <span className="relative z-10 text-purple-600">One study group.</span>
              <span className="absolute -bottom-2 left-0 w-full h-4 bg-yellow-300 border-2 border-zinc-900 -rotate-1 -z-0" />
            </span>
          </h1>

          <p className="text-lg sm:text-xl font-medium text-zinc-700 max-w-2xl mx-auto mb-10 leading-relaxed">
            Different colleges, different syllabuses, different schedules. Study
            with your group of friends while sharing real daily goals, live
            timers, and genuine accountability.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup">
              <button className="px-8 py-4 rounded-2xl text-base font-black border-2 border-zinc-900 bg-purple-500 text-white hover:bg-purple-600 shadow-[5px_5px_0px_0px_#18181B] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[7px_7px_0px_0px_#18181B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none flex items-center gap-2">
                Create Your Study Group
                <ArrowRight className="h-5 w-5" />
              </button>
            </Link>
            <Link href="/login">
              <button className="px-8 py-4 rounded-2xl text-base font-black border-2 border-zinc-900 bg-white text-zinc-900 hover:bg-zinc-50 shadow-[5px_5px_0px_0px_#18181B] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[7px_7px_0px_0px_#18181B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none">
                Join an Existing Group
              </button>
            </Link>
          </div>

          {/* Feature Highlights Pills */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
            {[
              { label: "Built for Friend Groups", bg: "bg-emerald-200" },
              { label: "Database Timestamp Timers", bg: "bg-cyan-200" },
              { label: "Google Meet Integrated", bg: "bg-rose-200" },
              { label: "Live Realtime Sync", bg: "bg-amber-200" },
            ].map((tag) => (
              <span
                key={tag.label}
                className={`paper-badge ${tag.bg} text-zinc-900 text-xs px-3 py-1 font-bold`}
              >
                ✓ {tag.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Marquee Ticker Strip */}
      <div className="border-b-2 border-zinc-900 bg-yellow-300 py-3 overflow-hidden select-none font-black text-sm uppercase tracking-widest text-zinc-900">
        <div className="flex gap-8 whitespace-nowrap animate-none justify-around">
          <span>⚡ GROUP OF FRIENDS</span>
          <span>•</span>
          <span>🎯 INDIVIDUAL DAILY GOALS</span>
          <span>•</span>
          <span>⏱️ SERVER-VERIFIED TIMERS</span>
          <span>•</span>
          <span>📹 SHARED GOOGLE MEET</span>
          <span>•</span>
          <span>📊 PERMANENT LOG ARCHIVE</span>
          <span>•</span>
          <span>🔒 ROW LEVEL SECURITY</span>
        </div>
      </div>

      {/* Bento-Grid Features (Paperfolio Style) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <div className="inline-block px-3 py-1 rounded-full border-2 border-zinc-900 bg-purple-200 text-xs font-black uppercase mb-3 shadow-[2px_2px_0px_#18181B]">
            Core Architecture
          </div>
          <h2 className="text-4xl sm:text-5xl font-black tracking-tight">
            Built for a group of friends who mean business.
          </h2>
          <p className="text-zinc-600 font-medium text-base mt-2 max-w-xl mx-auto">
            Not a generic Pomodoro timer. A private, shared accountability space for your whole study squad.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="paper-box p-6 paper-box-hover bg-white flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-purple-100 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center mb-4">
                <BookOpen className="h-6 w-6 text-purple-700" />
              </div>
              <span className="paper-badge bg-purple-200 mb-2">Daily Goals</span>
              <h3 className="text-xl font-black mt-2 mb-2">Individual Syllabuses</h3>
              <p className="text-sm text-zinc-600 leading-relaxed font-medium">
                Add your own subjects, coding assignments, or exam prep. See your
                friends&apos; daily targets side-by-side with priority tags.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t-2 border-zinc-900/10 flex items-center gap-2 text-xs font-bold text-purple-700">
              <span>Low • Medium • High Priorities</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="paper-box p-6 paper-box-hover bg-white flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center mb-4">
                <Timer className="h-6 w-6 text-emerald-700" />
              </div>
              <span className="paper-badge bg-emerald-200 mb-2">Study Room</span>
              <h3 className="text-xl font-black mt-2 mb-2">Independent Timers</h3>
              <p className="text-sm text-zinc-600 leading-relaxed font-medium">
                No fake mock timers. Server database timestamps calculate your
                exact study duration. Refreshing never erases running sessions.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t-2 border-zinc-900/10 flex items-center gap-2 text-xs font-bold text-emerald-700">
              <span>Start • Pause • Resume • End</span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="paper-box p-6 paper-box-hover bg-white flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-rose-100 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center mb-4">
                <Video className="h-6 w-6 text-rose-700" />
              </div>
              <span className="paper-badge bg-rose-200 mb-2">Room Sync</span>
              <h3 className="text-xl font-black mt-2 mb-2">Shared Google Meet</h3>
              <p className="text-sm text-zinc-600 leading-relaxed font-medium">
                One common room URL for your group of friends. Copy, open in
                1-click, and study together while keeping personal timers running.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t-2 border-zinc-900/10 flex items-center gap-2 text-xs font-bold text-rose-700">
              <span>1-Click Video Calls</span>
            </div>
          </div>

          {/* Card 4 - Wide */}
          <div className="md:col-span-2 paper-box p-8 paper-box-hover bg-gradient-to-br from-yellow-50 to-amber-50">
            <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-4">
              <div>
                <span className="paper-badge bg-amber-200 mb-2">Accountability</span>
                <h3 className="text-2xl font-black">Live Study Activity Feed</h3>
                <p className="text-sm text-zinc-600 font-medium mt-1">
                  When a friend starts studying or completes a coding milestone,
                  everyone in your study group gets notified in real-time.
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-200 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center flex-shrink-0">
                <Zap className="h-6 w-6 text-zinc-900" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs font-bold">
              <div className="p-3 bg-white rounded-xl border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] flex items-center gap-2">
                <span className="text-emerald-500 text-sm">▶️</span>
                <span>Aarav started a focus session</span>
              </div>
              <div className="p-3 bg-white rounded-xl border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] flex items-center gap-2">
                <span className="text-purple-500 text-sm">✅</span>
                <span>Riya finished &quot;DSA Arrays&quot;</span>
              </div>
            </div>
          </div>

          {/* Card 5 */}
          <div className="paper-box p-6 paper-box-hover bg-white flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-cyan-100 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center mb-4">
                <TrendingUp className="h-6 w-6 text-cyan-700" />
              </div>
              <span className="paper-badge bg-cyan-200 mb-2">History & Graphs</span>
              <h3 className="text-xl font-black mt-2 mb-2">Weekly Analytics</h3>
              <p className="text-sm text-zinc-600 leading-relaxed font-medium">
                Calendar log archive and Recharts comparison bars. Track study
                durations across months without data ever disappearing.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t-2 border-zinc-900/10 flex items-center gap-2 text-xs font-bold text-cyan-700">
              <span>Calendar + Recharts</span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works (3 Steps) */}
      <section className="border-y-2 border-zinc-900 bg-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <span className="paper-badge bg-emerald-200 mb-2">Setup Guide</span>
            <h2 className="text-4xl font-black">How to start with your group</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Create Study Group",
                desc: "Sign up and create your StudyRoom group. You get a unique 8-character invite code right away.",
                color: "bg-purple-200",
              },
              {
                step: "02",
                title: "Friends Join In",
                desc: "Share your invite code with your group of friends or classmates so everyone syncs inside one shared space.",
                color: "bg-yellow-200",
              },
              {
                step: "03",
                title: "Study & Sync",
                desc: "Add your personal academic goals, start the focus timer, and see everyone's live progress.",
                color: "bg-emerald-200",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="paper-box p-6 bg-[#F8F8F5] relative overflow-hidden"
              >
                <div
                  className={`w-12 h-12 rounded-xl ${s.color} border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center font-black text-lg mb-4`}
                >
                  {s.step}
                </div>
                <h3 className="text-xl font-black mb-2">{s.title}</h3>
                <p className="text-sm text-zinc-600 font-medium leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="max-w-5xl mx-auto px-4 py-20">
        <div className="paper-box p-8 sm:p-12 bg-purple-500 text-white border-2 border-zinc-900 shadow-[6px_6px_0px_0px_#18181B] text-center relative overflow-hidden">
          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <div className="inline-block px-3 py-1 rounded-full border-2 border-zinc-900 bg-yellow-300 text-zinc-900 text-xs font-black uppercase shadow-[2px_2px_0px_#18181B]">
              Ready to Study?
            </div>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
              Stop procrastinating in isolation.
            </h2>
            <p className="text-purple-100 font-medium text-base">
              Bring your group of friends and study partners together. One shared
              StudyRoom, independent study paths.
            </p>
            <div className="pt-2">
              <Link href="/signup">
                <button className="px-8 py-4 rounded-2xl text-base font-black border-2 border-zinc-900 bg-yellow-300 text-zinc-900 hover:bg-yellow-200 shadow-[4px_4px_0px_0px_#18181B] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none inline-flex items-center gap-2">
                  Launch Your StudyRoom <ArrowRight className="h-5 w-5" />
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-zinc-900 bg-white py-8 px-4 text-center text-xs font-bold text-zinc-600">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-purple-500 border-1.5 border-zinc-900 text-white font-black text-[10px] flex items-center justify-center">
              SR
            </div>
            <span className="font-black text-sm text-zinc-900">StudyRoom</span>
          </div>
          <p>© 2026 StudyRoom. Different paths. One study group.</p>
        </div>
      </footer>
    </div>
  );
}
