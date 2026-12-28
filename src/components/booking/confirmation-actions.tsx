"use client";

import { Download, Printer } from "lucide-react";
import type { Booking } from "@/lib/types";
import { formatCurrency } from "@/lib/pricing";

export function ConfirmationActions({ booking }: { booking: Booking }) {
  const handleDownload = () => {
    const lines = [
      "=================================================",
      "AURELIA — BEYOND THE ORDINARY",
      "RESERVATION CONFIRMATION",
      "=================================================",
      `Reference Code : ${booking.reference_code}`,
      `Status         : ${booking.status.toUpperCase()}`,
      `Payment Method : ${booking.payment_method.replace("_", " ").toUpperCase()}`,
      `Payment Status : ${booking.payment_status.toUpperCase()}`,
      "",
      `Guest          : ${booking.guest.full_name}`,
      `Email          : ${booking.guest.email}`,
      `Phone          : ${booking.guest.phone}`,
      `Country        : ${booking.guest.country}`,
      "",
      `Residence      : ${booking.room_name || booking.room_id}`,
      `Check-In       : ${booking.check_in}`,
      `Check-Out      : ${booking.check_out}`,
      `Nights         : ${booking.nights}`,
      `Guests         : ${booking.adults} Adults, ${booking.children} Children`,
      `Rooms          : ${booking.rooms_count}`,
      "",
      `Room Subtotal  : ${formatCurrency(booking.room_subtotal, booking.currency)}`,
      `Enhancements   : ${formatCurrency(booking.services_subtotal, booking.currency)}`,
      `Service Charge : ${formatCurrency(booking.service_charge, booking.currency)}`,
      `Taxes          : ${formatCurrency(booking.tax_amount, booking.currency)}`,
      `TOTAL AMOUNT   : ${formatCurrency(booking.total_amount, booking.currency)}`,
      "=================================================",
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AURELIA-${booking.reference_code}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="no-print flex flex-wrap gap-3">
      <button type="button" onClick={handleDownload} className="btn-ghost-luxury">
        <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
        Download Summary
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="btn-ghost-luxury"
      >
        <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
        Print Confirmation
      </button>
    </div>
  );
}
