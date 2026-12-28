"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { formatCurrency } from "@/lib/pricing";
import type { Booking, UserProfile } from "@/lib/types";
import { Footer } from "@/components/layout/footer";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/bookings").then((r) => (r.ok ? r.json() : { bookings: [] })),
    ])
      .then(([meData, bkData]) => {
        if (!meData?.user) {
          router.replace("/login");
          return;
        }
        setUser(meData.user);
        setFullName(meData.user.full_name || "");
        setPhone(meData.user.phone || "");
        setCountry(meData.user.country || "");
        setBookings(bkData.bookings || []);
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, phone, country }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setUser(data.user);
      setMessage("Profile updated successfully.");
    } else {
      setMessage(data.error || "Unable to update profile.");
    }
    setSaving(false);
  };

  const handleCancelRequest = async (ref: string) => {
    const res = await fetch(`/api/bookings/${ref}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Guest requested cancellation via account portal" }),
    });
    const data = await res.json();
    if (res.ok && data.booking) {
      setBookings((prev) =>
        prev.map((b) => (b.reference_code === ref ? data.booking : b))
      );
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#C7A66A]" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <>
      <div className="pt-32 pb-24 bg-[#090909] min-h-screen">
        <div className="mx-auto max-w-6xl px-6 lg:px-10 space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
                Private Account
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#F4F0E8]">
                {user.full_name || user.email}
              </h1>
              <p className="text-xs text-[#A7A29A]">{user.email}</p>
            </div>
            <div className="flex gap-3">
              {user.roles.includes("admin") && (
                <Link href="/admin" className="btn-ghost-luxury">
                  Admin Console
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="btn-ghost-luxury"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                Sign Out
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Reservations */}
            <div className="lg:col-span-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-light text-[#F4F0E8]">
                  My Reservations
                </h2>
                <Link href="/booking" className="text-[11px] uppercase tracking-[0.2em] text-[#C7A66A] hover:underline">
                  New Booking
                </Link>
              </div>

              {bookings.length === 0 ? (
                <div className="border border-white/12 bg-[#141414] p-10 text-center space-y-4">
                  <p className="text-sm text-[#A7A29A]">
                    You have no reservations yet.
                  </p>
                  <Link href="/booking" className="btn-luxury">
                    Reserve Your First Stay
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {bookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="border border-white/12 bg-[#141414] p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase tracking-[0.22em] text-[#C7A66A]">
                            {bk.reference_code}
                          </span>
                          <h3 className="font-serif text-2xl text-[#F4F0E8]">
                            {bk.room_name}
                          </h3>
                          <p className="text-xs text-[#A7A29A]">
                            {bk.check_in} → {bk.check_out} · {bk.nights} nights · {bk.adults} adults
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <span className="inline-block border border-[#C7A66A]/45 bg-[#C7A66A]/10 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-[#C7A66A]">
                            {bk.status.replace(/_/g, " ")}
                          </span>
                          <span className="block font-serif text-xl text-[#F4F0E8]">
                            {formatCurrency(bk.total_amount, bk.currency)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                        <Link
                          href={`/booking/confirmation/${bk.reference_code}`}
                          className="text-[11px] uppercase tracking-[0.2em] text-[#F4F0E8] hover:text-[#C7A66A]"
                        >
                          View Confirmation →
                        </Link>
                        {bk.status === "confirmed" || bk.status === "pending_payment" ? (
                          <button
                            type="button"
                            onClick={() => handleCancelRequest(bk.reference_code)}
                            className="text-[11px] uppercase tracking-[0.18em] text-[#e09393] hover:underline"
                          >
                            Request Cancellation
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Profile Form */}
            <aside className="lg:col-span-4">
              <form
                onSubmit={handleSaveProfile}
                className="border border-white/12 bg-[#141414] p-6 space-y-5"
              >
                <h2 className="font-serif text-2xl font-light text-[#F4F0E8]">
                  Guest Profile
                </h2>
                <div>
                  <label htmlFor="pf-name" className="label-luxury">
                    Full Name
                  </label>
                  <input
                    id="pf-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label htmlFor="pf-phone" className="label-luxury">
                    Phone
                  </label>
                  <input
                    id="pf-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label htmlFor="pf-country" className="label-luxury">
                    Country
                  </label>
                  <input
                    id="pf-country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="input-luxury"
                  />
                </div>
                {message && (
                  <p className="text-xs text-[#C7A66A]">{message}</p>
                )}
                <button type="submit" disabled={saving} className="btn-luxury w-full">
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </form>
            </aside>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
