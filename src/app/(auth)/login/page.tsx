'use client'

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginFormData } from "@/lib/validations";
import { login } from "@/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginFormData) {
    const formData = new FormData();
    formData.append("email", data.email);
    formData.append("password", data.password);

    const result = await login(formData);

    if (result.success) {
      toast.success("Welcome back! Redirecting to StudyRoom...");
      router.push("/dashboard");
      router.refresh();
    } else {
      toast.error(result.error || "Invalid email or password. Please try again.");
    }
  }

  return (
    <div className="paper-box p-8 bg-white border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B] max-w-md w-full">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-purple-500 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] flex items-center justify-center text-white font-black text-base tracking-tight mx-auto mb-3">
          SR
        </div>
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">
          Welcome Back
        </h1>
        <p className="text-xs font-bold text-zinc-500 mt-1">
          Sign in to your StudyRoom group
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs font-bold text-zinc-900 uppercase">
            Email Address
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="you@college.edu"
            {...register("email")}
            className="border-2 border-zinc-900 rounded-xl font-medium focus-visible:ring-0 focus-visible:border-purple-600"
          />
          {errors.email && (
            <p className="text-xs font-bold text-rose-600">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-xs font-bold text-zinc-900 uppercase">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs font-bold text-purple-700 hover:underline"
            >
              Forgot?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Your password"
              {...register("password")}
              className="border-2 border-zinc-900 rounded-xl font-medium pr-10 focus-visible:ring-0 focus-visible:border-purple-600"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-900"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs font-bold text-rose-600">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="paper-btn w-full h-12 bg-purple-500 text-white hover:bg-purple-600 text-sm font-black flex items-center justify-center gap-2 mt-6 shadow-[3px_3px_0px_#18181B]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Signing In...
            </>
          ) : (
            <>
              Sign In <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <div className="text-center mt-6 pt-4 border-t-2 border-zinc-900/10">
        <p className="text-xs font-bold text-zinc-600">
          New here?{" "}
          <Link href="/signup" className="text-purple-700 underline font-black hover:text-purple-900">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}
