import { describe, expect, it } from "vitest";
import {
  calculateBookingPricing,
  generateReferenceCode,
  validateGuestCapacity,
  validateStayDates,
} from "@/lib/pricing";
import type { HotelService } from "@/lib/types";

const mockServices: HotelService[] = [
  {
    id: "svc-breakfast",
    slug: "daily-breakfast",
    name: "Breakfast",
    description: "Daily breakfast",
    price: 50,
    pricing_type: "per_guest",
    is_active: true,
    sort_order: 1,
  },
  {
    id: "svc-transfer",
    slug: "airport-pickup",
    name: "Transfer",
    description: "Airport pickup",
    price: 200,
    pricing_type: "per_stay",
    is_active: true,
    sort_order: 2,
  },
];

describe("Pricing & Stay Validation", () => {
  it("calculates room subtotal, services, 10% service charge, and 12% tax accurately", () => {
    const result = calculateBookingPricing({
      roomRate: 1000,
      nights: 2,
      roomsCount: 1,
      adults: 2,
      children: 0,
      selectedServices: mockServices,
    });

    // Room: 1000 * 2 * 1 = 2000
    // Breakfast: 50 * 2 guests = 100
    // Transfer: 200 * 1 stay = 200
    // Base: 2300
    // Service charge (10%): 230
    // Tax (12% of 2530): 303.6
    // Total: 2833.6
    expect(result.room_subtotal).toBe(2000);
    expect(result.services_subtotal).toBe(300);
    expect(result.service_charge).toBe(230);
    expect(result.tax_amount).toBe(303.6);
    expect(result.total_amount).toBe(2833.6);
  });

  it("rejects check-out on or before check-in", () => {
    const check = validateStayDates("2027-05-10", "2027-05-10");
    expect(check.valid).toBe(false);
  });

  it("rejects stays exceeding 30 nights", () => {
    const check = validateStayDates("2027-05-01", "2027-06-15");
    expect(check.valid).toBe(false);
  });

  it("accepts valid future date ranges", () => {
    const check = validateStayDates("2027-05-10", "2027-05-14");
    expect(check.valid).toBe(true);
    if (check.valid) expect(check.nights).toBe(4);
  });

  it("enforces room guest capacity", () => {
    const room = { name: "Deluxe King Room", max_adults: 2, max_children: 1 };
    expect(validateGuestCapacity(room, 2, 1, 1).valid).toBe(true);
    expect(validateGuestCapacity(room, 3, 0, 1).valid).toBe(false);
    expect(validateGuestCapacity(room, 4, 0, 2).valid).toBe(true);
  });

  it("generates unique AUR reference codes", () => {
    const code = generateReferenceCode();
    expect(code).toMatch(/^AUR-\d{2}-[A-Z0-9]{6}$/);
  });
});
