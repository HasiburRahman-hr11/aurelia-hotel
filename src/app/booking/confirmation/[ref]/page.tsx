"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { clientGetBookingByReference } from "@/lib/client-store";
import { formatCurrency } from "@/lib/pricing";
import type { Booking } from "@/lib/types";
import { ConfirmationActions } from "@/components/booking/confirmation-actions";
import { Footer } from "@/components/layout/footer";

export default function BookingConfirmationPage() {
  const params = useParams<{ ref: string }>();
  const ref = params?.ref;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!ref) return;
    setBooking(clientGetBookingByReference(ref));
    setLoaded(true);
  }, [ref]);

  if (!loaded) {
    return <div className="min-h-screen bg-[#090909] pt-32" />;
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center px-6 text-center">
        <div className="space-y-4">
          <h1 className="font-serif text-4xl text-[#F4F0E8]">
            Reservation Not Found
          </h1>
          <p className="text-xs text-[#A7A29A]">
            No reservation with reference {ref} exists in this browser.
          </p>
          <Link href="/booking" className="btn-luxury">
            Make a Reservation
          </Link>
        </div>
      </div>
    );
  }

  const isConfirmed =
    booking.status === "confirmed" ||
    booking.status === "checked_in" ||
    booking.status === "checked_out";

  return (
    <>
      <div className="pt-32 pb-24 bg-[#090909] min-h-screen">
        <div className="mx-auto max-w-3xl px-6 lg:px-10 space-y-10">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-full border border-[#C7A66A]/60 bg-[#C7A66A]/10 mx-auto">
              {isConfirmed ? (
                <CheckCircle2 className="h-7 w-7 text-[#C7A66A]" strokeWidth={1.5} />
              ) : (
                <Clock className="h-7 w-7 text-[#C7A66A]" strokeWidth={1.5} />
              )}
            </div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
              {isConfirmed ? "Reservation Confirmed" : "Awaiting Payment Verification"}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#F4F0E8]">
              {isConfirmed
                ? "YOUR STAY IS CONFIRMED."
                : "YOUR RESERVATION IS HELD."}
            </h1>
            <p className="text-sm text-[#A7A29A]">
              {isConfirmed
                ? "An extraordinary experience awaits you at Aurelia."
                : "Your booking is reserved pending verified payment confirmation."}
            </p>
          </div>

          <div className="print-card border border-white/15 bg-[#141414] p-7 sm:p-10 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.22em] text-[#A7A29A]">
                  Booking Reference
                </span>
                <span className="font-serif text-3xl text-[#C7A66A] tracking-[0.06em]">
                  {booking.reference_code}
                </span>
              </div>
              <div className="text-right space-y-1">
                <span className="inline-block border border-[#C7A66A]/50 bg-[#C7A66A]/10 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#C7A66A]">
                  {booking.status.replace(/_/g, " ")}
                </span>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-[#A7A29A]">
                  Payment: {booking.payment_status.replace(/_/g, " ")}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div className="space-y-1">
                <span className="block text-[10px] uppercase tracking-[0.2em] text-[#A7A29A]">
                  Primary Guest
                </span>
                <p className="text-[#F4F0E8]">{booking.guest.full_name}</p>
                <p className="text-xs text-[#A7A29A]">{booking.guest.email}</p>
                <p className="text-xs text-[#A7A29A]">
                  {booking.guest.phone} · {booking.guest.country}
                </p>
              </div>
              <div className="space-y-1">
                <span className="block text-[10px] uppercase tracking-[0.2em] text-[#A7A29A]">
                  Residence & Dates
                </span>
                <p className="text-[#F4F0E8]">{booking.room_name}</p>
                <p className="text-xs text-[#A7A29A]">
                  {booking.check_in} → {booking.check_out} ({booking.nights} night
                  {booking.nights > 1 ? "s" : ""})
                </p>
                <p className="text-xs text-[#A7A29A]">
                  {booking.rooms_count} room · {booking.adults} adults
                  {booking.children > 0 ? `, ${booking.children} children` : ""}
                </p>
              </div>
            </div>

            <div className="border-t border-white/10 pt-6 space-y-2.5 text-xs">
              <div className="flex justify-between text-[#A7A29A]">
                <span>Room Subtotal</span>
                <span className="text-[#F4F0E8]">
                  {formatCurrency(booking.room_subtotal, booking.currency)}
                </span>
              </div>
              {booking.services.map((svc) => (
                <div key={svc.id} className="flex justify-between text-[#A7A29A]">
                  <span>{svc.service_name_snapshot}</span>
                  <span className="text-[#F4F0E8]">
                    {formatCurrency(svc.total_price, booking.currency)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-[#A7A29A]">
                <span>Service Charge (10%)</span>
                <span className="text-[#F4F0E8]">
                  {formatCurrency(booking.service_charge, booking.currency)}
                </span>
              </div>
              <div className="flex justify-between text-[#A7A29A]">
                <span>Taxes (12%)</span>
                <span className="text-[#F4F0E8]">
                  {formatCurrency(booking.tax_amount, booking.currency)}
                </span>
              </div>
              <div className="flex justify-between items-baseline border-t border-white/15 pt-4 mt-2">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#C7A66A]">
                  Total Amount
                </span>
                <span className="font-serif text-3xl text-[#F4F0E8]">
                  {formatCurrency(booking.total_amount, booking.currency)}
                </span>
              </div>
            </div>

            {booking.special_requests && (
              <div className="border-t border-white/10 pt-5">
                <span className="block text-[10px] uppercase tracking-[0.2em] text-[#A7A29A] mb-1">
                  Special Requests
                </span>
                <p className="text-xs text-[#D7D1C6] leading-relaxed">
                  {booking.special_requests}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
              <ConfirmationActions booking={booking} />
              <Link href="/" className="btn-luxury no-print">
                Return Home
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
