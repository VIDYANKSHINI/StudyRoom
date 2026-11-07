'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createGroupSchema, joinGroupSchema, type CreateGroupFormData, type JoinGroupFormData } from "@/lib/validations";
import { createGroup, joinGroup } from "@/actions/groups";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Users, Plus, Copy, Check, LogOut, ArrowRight } from "lucide-react";
import { logout } from "@/actions/auth";

export default function GroupPage() {
  const router = useRouter();
  const [createdGroup, setCreatedGroup] = useState<{ invite_code: string; group_id: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const createForm = useForm<CreateGroupFormData>({
    resolver: zodResolver(createGroupSchema),
  });

  const joinForm = useForm<JoinGroupFormData>({
    resolver: zodResolver(joinGroupSchema),
  });

  async function onCreateSubmit(data: CreateGroupFormData) {
    const formData = new FormData();
    formData.append("name", data.name);

    const result = await createGroup(formData);

    if (result.success && result.data) {
      setCreatedGroup(result.data);
      toast.success("Study circle created!");
    } else {
      toast.error(result.error || "Failed to create group.");
    }
  }

  async function onJoinSubmit(data: JoinGroupFormData) {
    const formData = new FormData();
    formData.append("invite_code", data.invite_code);

    const result = await joinGroup(formData);

    if (result.success) {
      toast.success("Joined the study circle!");
      router.push("/dashboard");
    } else {
      toast.error(result.error || "Failed to join group.");
    }
  }

  async function copyCode() {
    if (createdGroup?.invite_code) {
      await navigator.clipboard.writeText(createdGroup.invite_code);
      setCopied(true);
      toast.success("Invitation code copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  }

  if (createdGroup) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] flex items-center justify-center p-4">
        <div className="paper-box p-8 bg-white border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B] max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-yellow-300 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center text-3xl mx-auto">
            🎉
          </div>
          <div>
            <h2 className="text-2xl font-black text-zinc-900">Circle Created!</h2>
            <p className="text-xs font-bold text-zinc-500 mt-1">
              Give this code to your 2 friends to form your study circle.
            </p>
          </div>

          <div className="p-5 rounded-2xl border-2 border-zinc-900 bg-yellow-100 shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)]">
            <span className="paper-badge bg-white text-[10px] uppercase font-black mb-1">
              Circle Invite Code
            </span>
            <div className="text-4xl font-black font-mono tracking-widest text-zinc-900 mt-2">
              {createdGroup.invite_code}
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={copyCode}
              className="paper-btn w-full h-11 bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-black flex items-center justify-center gap-2"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" /> Copied to Clipboard
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Copy Invite Code
                </>
              )}
            </button>
            <button
              onClick={() => router.push("/dashboard")}
              className="paper-btn w-full h-12 bg-purple-500 text-white hover:bg-purple-600 text-sm font-black flex items-center justify-center gap-2"
            >
              Enter Dashboard <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5] flex items-center justify-center p-4">
      <div className="max-w-3xl w-full space-y-8">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-purple-500 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center text-white font-black text-xl mx-auto mb-3">
            3
          </div>
          <h1 className="text-3xl font-black text-zinc-900">
            Set Up Your Study Circle
          </h1>
          <p className="text-xs font-bold text-zinc-500 mt-1">
            Create a circle or enter an invite code to join friends.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Create */}
          <div className="paper-box p-6 bg-white border-2 border-zinc-900 shadow-[5px_5px_0px_#18181B] flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-purple-100 border-2 border-zinc-900 flex items-center justify-center mb-3 shadow-[2px_2px_0px_#18181B]">
                <Plus className="h-5 w-5 text-purple-700" />
              </div>
              <h2 className="text-xl font-black text-zinc-900">Create a Circle</h2>
              <p className="text-xs font-medium text-zinc-600 mt-1 leading-relaxed">
                Start a fresh study circle. You&apos;ll get an invite code for your 2 classmates.
              </p>

              <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4 mt-5">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-bold uppercase text-zinc-900">
                    Circle Name
                  </Label>
                  <Input
                    id="name"
                    placeholder="e.g. Final Year Prep"
                    {...createForm.register("name")}
                    className="border-2 border-zinc-900 rounded-xl font-medium"
                  />
                  {createForm.formState.errors.name && (
                    <p className="text-xs font-bold text-rose-600">
                      {createForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={createForm.formState.isSubmitting}
                  className="paper-btn w-full h-11 bg-purple-500 text-white hover:bg-purple-600 text-xs font-black flex items-center justify-center gap-1.5 mt-2"
                >
                  {createForm.formState.isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Create Circle"
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Card 2: Join */}
          <div className="paper-box p-6 bg-white border-2 border-zinc-900 shadow-[5px_5px_0px_#18181B] flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-100 border-2 border-zinc-900 flex items-center justify-center mb-3 shadow-[2px_2px_0px_#18181B]">
                <Users className="h-5 w-5 text-emerald-700" />
              </div>
              <h2 className="text-xl font-black text-zinc-900">Join a Circle</h2>
              <p className="text-xs font-medium text-zinc-600 mt-1 leading-relaxed">
                Already have an invitation code from your friend? Enter it to join.
              </p>

              <form onSubmit={joinForm.handleSubmit(onJoinSubmit)} className="space-y-4 mt-5">
                <div className="space-y-1.5">
                  <Label htmlFor="invite_code" className="text-xs font-bold uppercase text-zinc-900">
                    8-Digit Invite Code
                  </Label>
                  <Input
                    id="invite_code"
                    placeholder="e.g. ABCD1234"
                    className="border-2 border-zinc-900 rounded-xl font-mono uppercase font-black tracking-widest"
                    {...joinForm.register("invite_code")}
                    onChange={(e) => {
                      e.target.value = e.target.value.toUpperCase();
                      joinForm.setValue("invite_code", e.target.value);
                    }}
                  />
                  {joinForm.formState.errors.invite_code && (
                    <p className="text-xs font-bold text-rose-600">
                      {joinForm.formState.errors.invite_code.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={joinForm.formState.isSubmitting}
                  className="paper-btn w-full h-11 bg-emerald-400 text-zinc-900 hover:bg-emerald-300 text-xs font-black flex items-center justify-center gap-1.5 mt-2"
                >
                  {joinForm.formState.isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Join Circle"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="text-center pt-2">
          <form action={logout}>
            <button
              type="submit"
              className="text-xs font-bold text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1 underline"
            >
              <LogOut className="h-3 w-3" /> Sign Out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
