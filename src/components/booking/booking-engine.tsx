"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CreditCard,
  Hotel,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useBookingStore } from "@/store/booking-store";
import {
  calculateBookingPricing,
  formatCurrency,
  validateStayDates,
} from "@/lib/pricing";
import { guestInfoSchema } from "@/lib/validation";
import type { HotelService, Room } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { z } from "zod";

type GuestFormInput = z.input<typeof guestInfoSchema>;
type GuestFormOutput = z.output<typeof guestInfoSchema>;

interface AvailabilityItem {
  room: Room;
  available_count: number;
  is_available: boolean;
  unavailable_reason: string | null;
}

interface BookingEngineProps {
  stripeEnabled: boolean;
  initialServices: HotelService[];
}

export function BookingEngine({
  stripeEnabled,
  initialServices,
}: BookingEngineProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedSlug = searchParams.get("room");

  const {
    checkIn,
    checkOut,
    adults,
    children,
    roomsCount,
    selectedRoomId,
    selectedServiceIds,
    paymentMethod,
    guest,
    setDates,
    setGuests,
    selectRoom,
    toggleService,
    setPaymentMethod,
    setGuest,
  } = useBookingStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [availability, setAvailability] = useState<AvailabilityItem[]>([]);
  const [loadingAvail, setLoadingAvail] = useState(false);
  const [availError, setAvailError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [services, setServices] = useState<HotelService[]>(initialServices);

  const guestForm = useForm<GuestFormInput, unknown, GuestFormOutput>({
    resolver: zodResolver(guestInfoSchema),
    defaultValues: guest,
  });

  // Pre-fill guest email/name if authenticated
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d?.user) return;
        const curr = guestForm.getValues();
        if (!curr.email && d.user.email) guestForm.setValue("email", d.user.email);
        if (!curr.full_name && d.user.full_name)
          guestForm.setValue("full_name", d.user.full_name);
        if (!curr.phone && d.user.phone) guestForm.setValue("phone", d.user.phone);
        if (!curr.country && d.user.country)
          guestForm.setValue("country", d.user.country);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Check database availability whenever dates / guests change
  const checkAvailability = async () => {
    const check = validateStayDates(checkIn, checkOut);
    if (!check.valid) {
      setAvailError(check.error);
      setAvailability([]);
      return;
    }

    setLoadingAvail(true);
    setAvailError(null);
    try {
      const qs = new URLSearchParams({
        checkIn,
        checkOut,
        adults: String(adults),
        children: String(children),
        roomsCount: String(roomsCount),
      });
      const res = await fetch(`/api/availability?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setAvailError(data.error || "Unable to check availability.");
        setAvailability([]);
        return;
      }
      const list = (data.rooms || []) as AvailabilityItem[];
      setAvailability(list);
      if (data.services) setServices(data.services);

      // Handle preselected room slug from URL
      if (preselectedSlug) {
        const match = list.find((item) => item.room.slug === preselectedSlug);
        if (match && match.is_available) {
          selectRoom(match.room.id, match.room.slug);
        }
      } else if (selectedRoomId) {
        const stillValid = list.find(
          (i) => i.room.id === selectedRoomId && i.is_available
        );
        if (!stillValid) {
          const firstAvail = list.find((i) => i.is_available);
          if (firstAvail) selectRoom(firstAvail.room.id, firstAvail.room.slug);
        }
      } else {
        const firstAvail = list.find((i) => i.is_available);
        if (firstAvail) selectRoom(firstAvail.room.id, firstAvail.room.slug);
      }
    } catch {
      setAvailError("Network error while checking room availability.");
    } finally {
      setLoadingAvail(false);
    }
  };

  useEffect(() => {
    checkAvailability();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkIn, checkOut, adults, children, roomsCount]);

  const selectedRoomItem = useMemo(
    () => availability.find((i) => i.room.id === selectedRoomId) ?? null,
    [availability, selectedRoomId]
  );

  const dateValidation = useMemo(
    () => validateStayDates(checkIn, checkOut),
    [checkIn, checkOut]
  );

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const previewPricing = useMemo(() => {
    if (!selectedRoomItem || !dateValidation.valid) return null;
    return calculateBookingPricing({
      roomRate: selectedRoomItem.room.price_per_night,
      nights: dateValidation.nights,
      roomsCount,
      adults,
      children,
      selectedServices,
    });
  }, [
    selectedRoomItem,
    dateValidation,
    roomsCount,
    adults,
    children,
    selectedServices,
  ]);

  const handleGuestContinue = guestForm.handleSubmit((values) => {
    setGuest(values);
    setStep(3);
  });

  const handleConfirmBooking = async () => {
    if (!selectedRoomItem) {
      setSubmitError("Please select an available room first.");
      setStep(1);
      return;
    }

    const guestValues = guestForm.getValues();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_id: selectedRoomItem.room.id,
          check_in: checkIn,
          check_out: checkOut,
          adults,
          children,
          rooms_count: roomsCount,
          service_ids: selectedServiceIds,
          payment_method: paymentMethod,
          guest: guestValues,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Unable to complete reservation.");
        return;
      }

      const bookingRef = data.booking.reference_code as string;

      if (paymentMethod === "stripe" && stripeEnabled) {
        const stripeRes = await fetch("/api/checkout/stripe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference_code: bookingRef }),
        });
        const stripeData = await stripeRes.json();
        if (stripeRes.ok && stripeData.url) {
          window.location.href = stripeData.url;
          return;
        }
        // Redirect to confirmation page showing pending payment state
        router.push(`/booking/confirmation/${bookingRef}?checkout=pending`);
        return;
      }

      router.push(`/booking/confirmation/${bookingRef}`);
    } catch {
      setSubmitError("Network error while finalizing your reservation.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Stepper */}
      <div className="grid grid-cols-3 border border-white/12 bg-[#141414]">
        {[
          { num: 1, label: "Dates & Residence" },
          { num: 2, label: "Guest & Enhancements" },
          { num: 3, label: "Review & Payment" },
        ].map((item) => {
          const active = step === item.num;
          const completed = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num < step) setStep(item.num as 1 | 2 | 3);
              }}
              className={cn(
                "flex items-center justify-center gap-2.5 py-4 px-2 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] border-r last:border-r-0 border-white/10 transition-colors",
                active
                  ? "bg-[#C7A66A]/12 text-[#C7A66A]"
                  : completed
                    ? "text-[#F4F0E8] hover:bg-white/5"
                    : "text-[#A7A29A]/60"
              )}
            >
              <span
                className={cn(
                  "h-5 w-5 rounded-full border flex items-center justify-center text-[10px]",
                  active
                    ? "border-[#C7A66A] text-[#C7A66A]"
                    : completed
                      ? "border-[#C7A66A] bg-[#C7A66A] text-[#090909]"
                      : "border-white/20"
                )}
              >
                {completed ? <Check className="h-3 w-3" /> : item.num}
              </span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main Step Column */}
        <div className="lg:col-span-8 space-y-8">
          {/* STEP 1: DATES & ROOMS */}
          {step === 1 && (
            <div className="space-y-8">
              <div className="border border-white/12 bg-[#141414] p-6 sm:p-8 space-y-6">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[#C7A66A]">
                  <Calendar className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Select Stay Parameters</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="lg:col-span-1">
                    <label htmlFor="checkIn" className="label-luxury">
                      Check-In
                    </label>
                    <input
                      id="checkIn"
                      type="date"
                      value={checkIn}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setDates(e.target.value, checkOut)}
                      className="input-luxury text-xs"
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <label htmlFor="checkOut" className="label-luxury">
                      Check-Out
                    </label>
                    <input
                      id="checkOut"
                      type="date"
                      value={checkOut}
                      min={checkIn}
                      onChange={(e) => setDates(checkIn, e.target.value)}
                      className="input-luxury text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="adults" className="label-luxury">
                      Adults
                    </label>
                    <select
                      id="adults"
                      value={adults}
                      onChange={(e) =>
                        setGuests(Number(e.target.value), children, roomsCount)
                      }
                      className="input-luxury text-xs"
                    >
                      {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Adult" : "Adults"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="children" className="label-luxury">
                      Children
                    </label>
                    <select
                      id="children"
                      value={children}
                      onChange={(e) =>
                        setGuests(adults, Number(e.target.value), roomsCount)
                      }
                      className="input-luxury text-xs"
                    >
                      {[0, 1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Child" : "Children"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="roomsCount" className="label-luxury">
                      Rooms
                    </label>
                    <select
                      id="roomsCount"
                      value={roomsCount}
                      onChange={(e) =>
                        setGuests(adults, children, Number(e.target.value))
                      }
                      className="input-luxury text-xs"
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Room" : "Rooms"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {availError && (
                  <div className="flex items-start gap-2.5 border border-[#b85c5c]/50 bg-[#b85c5c]/10 p-3.5 text-xs text-[#f0b4b4]">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{availError}</span>
                  </div>
                )}
              </div>

              {/* Available Rooms List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#F4F0E8]">
                    Select Residence
                  </h2>
                  {loadingAvail && (
                    <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#C7A66A]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Checking Availability
                    </span>
                  )}
                </div>

                {availability.map((item) => {
                  const isSelected = selectedRoomId === item.room.id;
                  return (
                    <div
                      key={item.room.id}
                      onClick={() => {
                        if (item.is_available) {
                          selectRoom(item.room.id, item.room.slug);
                        }
                      }}
                      className={cn(
                        "grid grid-cols-1 sm:grid-cols-12 border bg-[#141414] transition-all overflow-hidden",
                        item.is_available
                          ? "cursor-pointer hover:border-[#C7A66A]/60"
                          : "opacity-55 cursor-not-allowed",
                        isSelected
                          ? "border-[#C7A66A]"
                          : "border-white/12"
                      )}
                    >
                      <div className="sm:col-span-4 aspect-[16/10] sm:aspect-auto bg-[#090909] overflow-hidden">
                        <img
                          src={item.room.images[0]?.url}
                          alt={item.room.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="sm:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <h3 className="font-serif text-2xl text-[#F4F0E8]">
                              {item.room.name}
                            </h3>
                            <p className="text-xs text-[#A7A29A]">
                              {item.room.size_sqm} m² · Up to {item.room.max_adults} Adults · {item.room.bed_type}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="font-serif text-2xl text-[#C7A66A]">
                              {formatCurrency(item.room.price_per_night)}
                            </span>
                            <span className="block text-[10px] uppercase tracking-[0.16em] text-[#A7A29A]">
                              / night
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-white/10">
                          {item.is_available ? (
                            <span className="text-[11px] uppercase tracking-[0.18em] text-[#6f9c7a]">
                              {item.available_count} available for your dates
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#e09393]">
                              {item.unavailable_reason || "Unavailable"}
                            </span>
                          )}

                          <span
                            className={cn(
                              "px-3 py-1 text-[10px] uppercase tracking-[0.2em] border",
                              isSelected
                                ? "bg-[#C7A66A] text-[#090909] border-[#C7A66A] font-semibold"
                                : "border-white/20 text-[#F4F0E8]"
                            )}
                          >
                            {isSelected ? "Selected" : "Select"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!selectedRoomItem || !selectedRoomItem.is_available || !dateValidation.valid}
                  onClick={() => setStep(2)}
                  className="btn-luxury"
                >
                  Continue to Guest Details
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: GUEST INFO & OPTIONAL EXTRAS */}
          {step === 2 && (
            <form onSubmit={handleGuestContinue} className="space-y-8">
              <div className="border border-white/12 bg-[#141414] p-6 sm:p-8 space-y-6">
                <h2 className="font-serif text-3xl font-light text-[#F4F0E8]">
                  Guest Information
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="sm:col-span-2">
                    <label htmlFor="full_name" className="label-luxury">
                      Full Name *
                    </label>
                    <input
                      id="full_name"
                      type="text"
                      placeholder="As shown on passport or ID"
                      {...guestForm.register("full_name")}
                      className="input-luxury"
                    />
                    {guestForm.formState.errors.full_name && (
                      <p className="mt-1.5 text-xs text-[#e09393]">
                        {guestForm.formState.errors.full_name.message}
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
                      placeholder="guest@example.com"
                      {...guestForm.register("email")}
                      className="input-luxury"
                    />
                    {guestForm.formState.errors.email && (
                      <p className="mt-1.5 text-xs text-[#e09393]">
                        {guestForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="phone" className="label-luxury">
                      Phone Number *
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      placeholder="+41 44 555 0100"
                      {...guestForm.register("phone")}
                      className="input-luxury"
                    />
                    {guestForm.formState.errors.phone && (
                      <p className="mt-1.5 text-xs text-[#e09393]">
                        {guestForm.formState.errors.phone.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="country" className="label-luxury">
                      Country of Residence *
                    </label>
                    <input
                      id="country"
                      type="text"
                      placeholder="Switzerland"
                      {...guestForm.register("country")}
                      className="input-luxury"
                    />
                    {guestForm.formState.errors.country && (
                      <p className="mt-1.5 text-xs text-[#e09393]">
                        {guestForm.formState.errors.country.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="special_requests" className="label-luxury">
                      Special Requests (Optional)
                    </label>
                    <textarea
                      id="special_requests"
                      rows={3}
                      placeholder="Arrival time, dietary preferences, celebration notes..."
                      {...guestForm.register("special_requests")}
                      className="input-luxury resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Optional Enhancements */}
              <div className="border border-white/12 bg-[#141414] p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <h3 className="font-serif text-2xl font-light text-[#F4F0E8]">
                    Curated Stay Enhancements
                  </h3>
                  <p className="text-xs text-[#A7A29A]">
                    Select optional experiences to tailor your arrival. Final pricing is verified server-side.
                  </p>
                </div>

                <div className="space-y-3">
                  {services.map((svc) => {
                    const checked = selectedServiceIds.includes(svc.id);
                    return (
                      <label
                        key={svc.id}
                        className={cn(
                          "flex items-start justify-between gap-4 border p-4 cursor-pointer transition-colors",
                          checked
                            ? "border-[#C7A66A] bg-[#C7A66A]/8"
                            : "border-white/10 hover:border-white/25"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleService(svc.id)}
                            className="mt-1 accent-[#C7A66A]"
                          />
                          <div>
                            <span className="block text-sm text-[#F4F0E8]">
                              {svc.name}
                            </span>
                            <span className="block text-xs text-[#A7A29A] mt-0.5">
                              {svc.description}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-sm text-[#C7A66A]">
                            {formatCurrency(svc.price)}
                          </span>
                          <span className="block text-[10px] uppercase tracking-[0.16em] text-[#A7A29A]">
                            {svc.pricing_type.replace("_", " ")}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-ghost-luxury"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <button type="submit" className="btn-luxury">
                  Review Reservation
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: REVIEW & PAYMENT */}
          {step === 3 && (
            <div className="space-y-8">
              <div className="border border-white/12 bg-[#141414] p-6 sm:p-8 space-y-6">
                <h2 className="font-serif text-3xl font-light text-[#F4F0E8]">
                  Select Payment Method
                </h2>

                <div className="space-y-4">
                  {/* Pay at Hotel */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("pay_at_hotel")}
                    className={cn(
                      "w-full text-left border p-5 flex items-start justify-between gap-4 transition-colors",
                      paymentMethod === "pay_at_hotel"
                        ? "border-[#C7A66A] bg-[#C7A66A]/10"
                        : "border-white/12 hover:border-white/30"
                    )}
                  >
                    <div className="flex items-start gap-3.5">
                      <Hotel className="h-5 w-5 text-[#C7A66A] mt-0.5" strokeWidth={1.5} />
                      <div className="space-y-1">
                        <span className="block text-sm font-medium text-[#F4F0E8]">
                          Pay at Hotel Upon Arrival
                        </span>
                        <span className="block text-xs text-[#A7A29A]">
                          Confirm your reservation immediately with no upfront charge. Settle directly at our private reception desk.
                        </span>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "h-4 w-4 rounded-full border mt-1 shrink-0",
                        paymentMethod === "pay_at_hotel"
                          ? "border-[#C7A66A] bg-[#C7A66A]"
                          : "border-white/30"
                      )}
                    />
                  </button>

                  {/* Stripe Card */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("stripe")}
                    className={cn(
                      "w-full text-left border p-5 flex items-start justify-between gap-4 transition-colors",
                      paymentMethod === "stripe"
                        ? "border-[#C7A66A] bg-[#C7A66A]/10"
                        : "border-white/12 hover:border-white/30"
                    )}
                  >
                    <div className="flex items-start gap-3.5">
                      <CreditCard className="h-5 w-5 text-[#C7A66A] mt-0.5" strokeWidth={1.5} />
                      <div className="space-y-1">
                        <span className="block text-sm font-medium text-[#F4F0E8]">
                          Card Payment via Stripe (Test Mode Architecture)
                        </span>
                        <span className="block text-xs text-[#A7A29A]">
                          {stripeEnabled
                            ? "Redirects securely to Stripe Checkout. Payment is verified strictly via signed webhook."
                            : "Stripe test credentials are not set in .env.local. Select Pay at Hotel to complete a booking right now, or add STRIPE_SECRET_KEY to enable card checkout."}
                        </span>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "h-4 w-4 rounded-full border mt-1 shrink-0",
                        paymentMethod === "stripe"
                          ? "border-[#C7A66A] bg-[#C7A66A]"
                          : "border-white/30"
                      )}
                    />
                  </button>
                </div>

                <div className="flex items-center gap-2.5 text-xs text-[#A7A29A] pt-2">
                  <ShieldCheck className="h-4 w-4 text-[#C7A66A]" strokeWidth={1.5} />
                  <span>
                    All totals, taxes, and room inventory are atomically verified on the server prior to confirmation.
                  </span>
                </div>

                {submitError && (
                  <div className="flex items-start gap-2.5 border border-[#b85c5c]/50 bg-[#b85c5c]/10 p-4 text-xs text-[#f0b4b4]">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-ghost-luxury"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting || (paymentMethod === "stripe" && !stripeEnabled)}
                  onClick={handleConfirmBooking}
                  className="btn-luxury"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Processing...
                    </>
                  ) : paymentMethod === "stripe" ? (
                    "Proceed to Stripe Checkout"
                  ) : (
                    "Confirm Reservation"
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Live Booking Summary */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-28 border border-white/15 bg-[#141414] p-6 sm:p-7 space-y-6">
            <h3 className="font-serif text-2xl font-light text-[#F4F0E8] border-b border-white/10 pb-4">
              Reservation Summary
            </h3>

            {selectedRoomItem ? (
              <div className="space-y-5">
                <div className="flex gap-4">
                  <div className="h-20 w-24 shrink-0 bg-[#090909] overflow-hidden border border-white/10">
                    <img
                      src={selectedRoomItem.room.images[0]?.url}
                      alt={selectedRoomItem.room.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-serif text-lg text-[#F4F0E8]">
                      {selectedRoomItem.room.name}
                    </h4>
                    <p className="text-[11px] text-[#A7A29A]">
                      {checkIn} → {checkOut}
                    </p>
                    <p className="text-[11px] text-[#A7A29A]">
                      {roomsCount} Room{roomsCount > 1 ? "s" : ""} · {adults} Adults
                      {children > 0 ? `, ${children} Child` : ""}
                    </p>
                  </div>
                </div>

                {previewPricing && (
                  <div className="space-y-2.5 text-xs border-t border-white/10 pt-4">
                    <div className="flex justify-between text-[#A7A29A]">
                      <span>
                        {formatCurrency(previewPricing.room_rate)} × {previewPricing.nights} night{previewPricing.nights > 1 ? "s" : ""} × {previewPricing.rooms_count}
                      </span>
                      <span className="text-[#F4F0E8]">
                        {formatCurrency(previewPricing.room_subtotal)}
                      </span>
                    </div>

                    {previewPricing.services.map((s) => (
                      <div key={s.service_id} className="flex justify-between text-[#A7A29A]">
                        <span className="pr-2">{s.name}</span>
                        <span className="text-[#F4F0E8] shrink-0">
                          {formatCurrency(s.total_price)}
                        </span>
                      </div>
                    ))}

                    <div className="flex justify-between text-[#A7A29A]">
                      <span>Service Charge (10%)</span>
                      <span className="text-[#F4F0E8]">
                        {formatCurrency(previewPricing.service_charge)}
                      </span>
                    </div>

                    <div className="flex justify-between text-[#A7A29A]">
                      <span>Taxes & Levy (12%)</span>
                      <span className="text-[#F4F0E8]">
                        {formatCurrency(previewPricing.tax_amount)}
                      </span>
                    </div>

                    <div className="flex justify-between items-baseline border-t border-white/15 pt-4 mt-2">
                      <span className="text-[11px] uppercase tracking-[0.2em] text-[#C7A66A]">
                        Total Estimate
                      </span>
                      <span className="font-serif text-3xl text-[#F4F0E8]">
                        {formatCurrency(previewPricing.total_amount)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#A7A29A]">
                Select your dates and residence to see a live pricing breakdown.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
