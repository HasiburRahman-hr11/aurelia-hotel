"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { signupSchema } from "@/lib/validation";
import type { z } from "zod";

type SignupFormInput = z.input<typeof signupSchema>;
type SignupFormOutput = z.output<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<SignupFormInput, unknown, SignupFormOutput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      country: "",
      password: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create account.");
        return;
      }
      router.push("/account");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <div className="min-h-screen bg-[#090909] flex items-center justify-center px-6 pt-28 pb-16">
      <div className="w-full max-w-md border border-white/15 bg-[#141414] p-8 sm:p-10 space-y-8">
        <div className="space-y-2 text-center">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
            Membership
          </p>
          <h1 className="font-serif text-4xl font-light text-[#F4F0E8]">
            Create Account
          </h1>
          <p className="text-xs text-[#A7A29A]">
            Manage stays, arrival preferences, and direct suite reservations.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="full_name" className="label-luxury">
              Full Name *
            </label>
            <input
              id="full_name"
              type="text"
              {...form.register("full_name")}
              className="input-luxury"
            />
            {form.formState.errors.full_name && (
              <p className="mt-1 text-xs text-[#e09393]">
                {form.formState.errors.full_name.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="label-luxury">
              Email Address *
            </label>
            <input
              id="email"
              type="email"
              {...form.register("email")}
              className="input-luxury"
            />
            {form.formState.errors.email && (
              <p className="mt-1 text-xs text-[#e09393]">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="phone" className="label-luxury">
                Phone
              </label>
              <input
                id="phone"
                type="tel"
                {...form.register("phone")}
                className="input-luxury"
              />
            </div>
            <div>
              <label htmlFor="country" className="label-luxury">
                Country
              </label>
              <input
                id="country"
                type="text"
                {...form.register("country")}
                className="input-luxury"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="label-luxury">
              Password (min 8 chars) *
            </label>
            <input
              id="password"
              type="password"
              {...form.register("password")}
              className="input-luxury"
            />
            {form.formState.errors.password && (
              <p className="mt-1 text-xs text-[#e09393]">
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
                Creating Account...
              </>
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        <p className="text-center text-xs text-[#A7A29A] border-t border-white/10 pt-5">
          Already have an account?{" "}
          <Link href="/login" className="text-[#C7A66A] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
