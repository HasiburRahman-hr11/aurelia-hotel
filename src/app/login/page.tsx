"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { loginSchema } from "@/lib/validation";
import type { z } from "zod";

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to sign in.");
        return;
      }
      if (data.user?.roles?.includes("admin")) {
        router.push("/admin");
      } else {
        router.push("/account");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <div className="min-h-screen bg-[#090909] flex items-center justify-center px-6 pt-28 pb-16">
      <div className="w-full max-w-md border border-white/15 bg-[#141414] p-8 sm:p-10 space-y-8">
        <div className="space-y-2 text-center">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
            Private Portal
          </p>
          <h1 className="font-serif text-4xl font-light text-[#F4F0E8]">
            Welcome Back
          </h1>
          <p className="text-xs text-[#A7A29A]">
            Access your reservations, preferences, and private concierge.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="label-luxury">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              {...form.register("email")}
              placeholder="guest@aurelia.hotel"
              className="input-luxury"
            />
            {form.formState.errors.email && (
              <p className="mt-1.5 text-xs text-[#e09393]">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="label-luxury">
              Password
            </label>
            <input
              id="password"
              type="password"
              {...form.register("password")}
              placeholder="••••••••••••"
              className="input-luxury"
            />
            {form.formState.errors.password && (
              <p className="mt-1.5 text-xs text-[#e09393]">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 border border-[#b85c5c]/50 bg-[#b85c5c]/10 p-3 text-xs text-[#f0b4b4]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-luxury w-full">
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="border-t border-white/10 pt-5 space-y-3 text-center text-xs text-[#A7A29A]">
          <p>
            New to Aurelia?{" "}
            <Link href="/signup" className="text-[#C7A66A] hover:underline">
              Create an Account
            </Link>
          </p>
          <p className="text-[11px] text-[#A7A29A]/70 leading-relaxed">
            Local dev demo credentials are documented in README.md.
          </p>
        </div>
      </div>
    </div>
  );
}
