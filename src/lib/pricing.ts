import { differenceInCalendarDays, isBefore, parseISO, startOfDay } from "date-fns";
import type { HotelService, PricingBreakdown, Room } from "./types";

export const SERVICE_CHARGE_RATE = 0.1; // 10%
export const TAX_RATE = 0.12; // 12%
export const MIN_STAY_NIGHTS = 1;
export const MAX_STAY_NIGHTS = 30;
export const CURRENCY = "USD";

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function validateStayDates(
  checkInStr: string,
  checkOutStr: string,
  options?: { allowPastForTests?: boolean }
): { valid: true; nights: number } | { valid: false; error: string } {
  const checkIn = parseISO(checkInStr);
  const checkOut = parseISO(checkOutStr);

  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    return { valid: false, error: "Please select valid check-in and check-out dates." };
  }

  if (!options?.allowPastForTests && isBefore(startOfDay(checkIn), startOfDay(new Date()))) {
    return { valid: false, error: "Check-in date cannot be in the past." };
  }

  const nights = differenceInCalendarDays(checkOut, checkIn);

  if (nights < MIN_STAY_NIGHTS) {
    return { valid: false, error: "Check-out must be at least 1 night after check-in." };
  }

  if (nights > MAX_STAY_NIGHTS) {
    return { valid: false, error: `Maximum stay is ${MAX_STAY_NIGHTS} nights per reservation.` };
  }

  return { valid: true, nights };
}

export function validateGuestCapacity(
  room: Pick<Room, "max_adults" | "max_children" | "name">,
  adults: number,
  children: number,
  roomsCount: number
): { valid: true } | { valid: false; error: string } {
  const maxAdultsTotal = room.max_adults * roomsCount;
  const maxChildrenTotal = room.max_children * roomsCount;

  if (adults < 1) {
    return { valid: false, error: "At least one adult guest is required." };
  }
  if (adults > maxAdultsTotal) {
    return {
      valid: false,
      error: `${room.name} accommodates up to ${maxAdultsTotal} adults across ${roomsCount} room${roomsCount > 1 ? "s" : ""}.`,
    };
  }
  if (children > maxChildrenTotal) {
    return {
      valid: false,
      error: `${room.name} accommodates up to ${maxChildrenTotal} children across ${roomsCount} room${roomsCount > 1 ? "s" : ""}.`,
    };
  }
  return { valid: true };
}

export function calculateBookingPricing(params: {
  roomRate: number;
  nights: number;
  roomsCount: number;
  adults: number;
  children: number;
  selectedServices: HotelService[];
}): PricingBreakdown {
  const { roomRate, nights, roomsCount, adults, children, selectedServices } = params;
  const totalGuests = adults + children;

  const roomSubtotal = roundMoney(roomRate * nights * roomsCount);

  const services = selectedServices.map((svc) => {
    let quantity = 1;
    if (svc.pricing_type === "per_night") {
      quantity = nights * roomsCount;
    } else if (svc.pricing_type === "per_guest") {
      quantity = Math.max(1, totalGuests);
    } else {
      quantity = roomsCount;
    }
    const totalPrice = roundMoney(svc.price * quantity);
    return {
      service_id: svc.id,
      name: svc.name,
      pricing_type: svc.pricing_type,
      unit_price: svc.price,
      quantity,
      total_price: totalPrice,
    };
  });

  const servicesSubtotal = roundMoney(
    services.reduce((sum, item) => sum + item.total_price, 0)
  );

  const taxableBase = roomSubtotal + servicesSubtotal;
  const serviceCharge = roundMoney(taxableBase * SERVICE_CHARGE_RATE);
  const taxAmount = roundMoney((taxableBase + serviceCharge) * TAX_RATE);
  const totalAmount = roundMoney(taxableBase + serviceCharge + taxAmount);

  return {
    nights,
    rooms_count: roomsCount,
    room_rate: roundMoney(roomRate),
    room_subtotal: roomSubtotal,
    services,
    services_subtotal: servicesSubtotal,
    service_charge_rate: SERVICE_CHARGE_RATE,
    service_charge: serviceCharge,
    tax_rate: TAX_RATE,
    tax_amount: taxAmount,
    total_amount: totalAmount,
    currency: CURRENCY,
  };
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function generateReferenceCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const year = new Date().getFullYear().toString().slice(-2);
  return `AUR-${year}-${suffix}`;
}
