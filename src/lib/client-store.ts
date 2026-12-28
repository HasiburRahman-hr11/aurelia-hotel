"use client";

import {
  calculateBookingPricing,
  generateReferenceCode,
  validateGuestCapacity,
  validateStayDates,
} from "@/lib/pricing";
import { SEED_AMENITIES, SEED_ROOMS, SEED_SERVICES } from "@/lib/db/seed-data";
import type {
  AdminOverviewStats,
  Amenity,
  Booking,
  BookingStatus,
  HotelService,
  PaymentMethod,
  PaymentStatus,
  Room,
  RoomCategory,
  UserProfile,
} from "@/lib/types";

interface StoredUser extends UserProfile {
  password: string;
}

interface AureliaBrowserDb {
  users: StoredUser[];
  rooms: Room[];
  amenities: Amenity[];
  services: HotelService[];
  bookings: Booking[];
  sessionUserId: string | null;
}

export interface GuestSummary {
  email: string;
  full_name: string;
  phone: string;
  country: string;
  bookings_count: number;
  total_spent: number;
  last_stay: string;
}

const STORAGE_KEY = "aurelia-hotel-db-v1";
export const AUTH_CHANGE_EVENT = "aurelia-auth-change";

function makeInitialDb(): AureliaBrowserDb {
  const now = new Date().toISOString();
  const futureCheckIn = new Date(Date.now() + 7 * 86400000)
    .toISOString()
    .slice(0, 10);
  const futureCheckOut = new Date(Date.now() + 10 * 86400000)
    .toISOString()
    .slice(0, 10);

  return {
    users: [
      {
        id: "user-admin-1",
        email: "admin@aurelia.hotel",
        full_name: "Elena Rostova",
        phone: "+41 44 555 0100",
        country: "Switzerland",
        roles: ["admin", "guest"],
        password: "AureliaAdmin!2026",
        created_at: now,
      },
      {
        id: "user-guest-1",
        email: "guest@aurelia.hotel",
        full_name: "Julian Vance",
        phone: "+1 212 555 0194",
        country: "United States",
        roles: ["guest"],
        password: "AureliaGuest!2026",
        created_at: now,
      },
    ],
    rooms: JSON.parse(JSON.stringify(SEED_ROOMS)) as Room[],
    amenities: JSON.parse(JSON.stringify(SEED_AMENITIES)) as Amenity[],
    services: JSON.parse(JSON.stringify(SEED_SERVICES)) as HotelService[],
    bookings: [
      {
        id: "bk-seed-1",
        reference_code: "AUR-26-LX92K1",
        user_id: "user-guest-1",
        room_id: "room-executive-suite",
        room_name: "Executive Suite",
        room_slug: "executive-suite",
        room_image: SEED_ROOMS[2].images[0].url,
        check_in: futureCheckIn,
        check_out: futureCheckOut,
        nights: 3,
        rooms_count: 1,
        adults: 2,
        children: 0,
        room_rate_snapshot: 1580,
        room_subtotal: 4740,
        services_subtotal: 190,
        service_charge: 493,
        tax_amount: 650.76,
        total_amount: 6073.76,
        currency: "USD",
        status: "confirmed",
        payment_method: "pay_at_hotel",
        payment_status: "pending",
        special_requests:
          "High floor overlooking the harbor, sparkling water on arrival.",
        cancellation_reason: null,
        guest: {
          id: "bg-seed-1",
          booking_id: "bk-seed-1",
          full_name: "Julian Vance",
          email: "guest@aurelia.hotel",
          phone: "+1 212 555 0194",
          country: "United States",
          is_primary: true,
        },
        services: [
          {
            id: "bs-seed-1",
            booking_id: "bk-seed-1",
            service_id: "svc-transfer",
            service_name_snapshot: "Private Chauffeur Transfer",
            unit_price_snapshot: 190,
            pricing_type_snapshot: "per_stay",
            quantity: 1,
            total_price: 190,
          },
        ],
        created_at: now,
        updated_at: now,
      },
    ],
    sessionUserId: null,
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readDb(): AureliaBrowserDb {
  if (!isBrowser()) {
    return makeInitialDb();
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = makeInitialDb();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as AureliaBrowserDb;
  } catch {
    const initial = makeInitialDb();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function writeDb(db: AureliaBrowserDb): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function notifyAuthChange(): void {
  if (isBrowser()) {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

function toPublicProfile(user: StoredUser): UserProfile {
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    country: user.country,
    roles: user.roles,
    created_at: user.created_at,
  };
}

function datesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && aEnd > bStart;
}

function availableCountForRoom(
  db: AureliaBrowserDb,
  room: Room,
  checkIn: string,
  checkOut: string
): number {
  const booked = db.bookings
    .filter(
      (b) =>
        b.room_id === room.id &&
        b.status !== "cancelled" &&
        datesOverlap(b.check_in, b.check_out, checkIn, checkOut)
    )
    .reduce((sum, b) => sum + b.rooms_count, 0);
  return Math.max(0, room.total_inventory - booked);
}

function uid(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

// =====================================================================
// PUBLIC CATALOG
// =====================================================================

export function clientListRooms(options?: { includeInactive?: boolean }): Room[] {
  const db = readDb();
  return db.rooms
    .filter((r) => options?.includeInactive || r.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function clientGetRoomBySlugOrId(identifier: string): Room | null {
  const rooms = clientListRooms({ includeInactive: true });
  return rooms.find((r) => r.slug === identifier || r.id === identifier) ?? null;
}

export function clientListHotelServices(): HotelService[] {
  const db = readDb();
  return db.services
    .filter((s) => s.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function clientCheckAvailability(params: {
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  roomsCount: number;
}): {
  error?: string;
  nights?: number;
  rooms: Array<{
    room: Room;
    available_count: number;
    is_available: boolean;
    unavailable_reason: string | null;
  }>;
  services: HotelService[];
} {
  const dateCheck = validateStayDates(params.checkIn, params.checkOut);
  if (!dateCheck.valid) {
    return { error: dateCheck.error, rooms: [], services: clientListHotelServices() };
  }

  const db = readDb();
  const rooms = db.rooms
    .filter((r) => r.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((room) => {
      const capCheck = validateGuestCapacity(
        room,
        params.adults,
        params.children,
        params.roomsCount
      );
      const avail = availableCountForRoom(db, room, params.checkIn, params.checkOut);
      return {
        room: { ...room, available_count: avail },
        available_count: avail,
        is_available: avail >= params.roomsCount && capCheck.valid,
        unavailable_reason: !capCheck.valid
          ? capCheck.error
          : avail < params.roomsCount
            ? `Only ${avail} left for selected dates.`
            : null,
      };
    });

  return {
    nights: dateCheck.nights,
    rooms,
    services: db.services
      .filter((s) => s.is_active)
      .sort((a, b) => a.sort_order - b.sort_order),
  };
}

// =====================================================================
// BOOKINGS
// =====================================================================

export function clientCreateBooking(input: {
  room_id: string;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
  rooms_count: number;
  service_ids: string[];
  payment_method: PaymentMethod;
  guest: {
    full_name: string;
    email: string;
    phone: string;
    country: string;
    special_requests?: string;
  };
}): Booking {
  const dateCheck = validateStayDates(input.check_in, input.check_out);
  if (!dateCheck.valid) {
    throw new Error(dateCheck.error);
  }

  const db = readDb();
  const room = db.rooms.find(
    (r) => (r.id === input.room_id || r.slug === input.room_id) && r.is_active
  );
  if (!room) {
    throw new Error("Selected room is no longer available.");
  }

  const capCheck = validateGuestCapacity(
    room,
    input.adults,
    input.children,
    input.rooms_count
  );
  if (!capCheck.valid) {
    throw new Error(capCheck.error);
  }

  const avail = availableCountForRoom(db, room, input.check_in, input.check_out);
  if (avail < input.rooms_count) {
    throw new Error(
      `Only ${avail} ${room.name}${avail === 1 ? "" : "s"} remaining for those dates.`
    );
  }

  const selectedServices = db.services.filter(
    (s) => s.is_active && input.service_ids.includes(s.id)
  );

  const pricing = calculateBookingPricing({
    roomRate: room.price_per_night,
    nights: dateCheck.nights,
    roomsCount: input.rooms_count,
    adults: input.adults,
    children: input.children,
    selectedServices,
  });

  const now = new Date().toISOString();
  const bookingId = uid("bk");
  const booking: Booking = {
    id: bookingId,
    reference_code: generateReferenceCode(),
    user_id: db.sessionUserId,
    room_id: room.id,
    room_name: room.name,
    room_slug: room.slug,
    room_image: room.images[0]?.url,
    check_in: input.check_in,
    check_out: input.check_out,
    nights: pricing.nights,
    rooms_count: input.rooms_count,
    adults: input.adults,
    children: input.children,
    room_rate_snapshot: pricing.room_rate,
    room_subtotal: pricing.room_subtotal,
    services_subtotal: pricing.services_subtotal,
    service_charge: pricing.service_charge,
    tax_amount: pricing.tax_amount,
    total_amount: pricing.total_amount,
    currency: pricing.currency,
    status: input.payment_method === "pay_at_hotel" ? "confirmed" : "pending_payment",
    payment_method: input.payment_method,
    payment_status: input.payment_method === "pay_at_hotel" ? "pending" : "unpaid",
    special_requests: input.guest.special_requests || "",
    cancellation_reason: null,
    guest: {
      id: uid("bg"),
      booking_id: bookingId,
      full_name: input.guest.full_name,
      email: input.guest.email,
      phone: input.guest.phone,
      country: input.guest.country,
      is_primary: true,
    },
    services: pricing.services.map((s) => ({
      id: uid("bs"),
      booking_id: bookingId,
      service_id: s.service_id,
      service_name_snapshot: s.name,
      unit_price_snapshot: s.unit_price,
      pricing_type_snapshot: s.pricing_type,
      quantity: s.quantity,
      total_price: s.total_price,
    })),
    created_at: now,
    updated_at: now,
  };

  db.bookings.unshift(booking);
  writeDb(db);
  return booking;
}

export function clientGetBookingByReference(referenceCode: string): Booking | null {
  const db = readDb();
  return (
    db.bookings.find(
      (b) => b.reference_code === referenceCode || b.id === referenceCode
    ) ?? null
  );
}

export function clientListMyBookings(): Booking[] {
  const db = readDb();
  if (!db.sessionUserId) return [];
  return db.bookings
    .filter((b) => b.user_id === db.sessionUserId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function clientCancelBooking(referenceCode: string, reason: string): Booking {
  const db = readDb();
  if (!db.sessionUserId) throw new Error("Authentication required.");
  const currentUser = db.users.find((u) => u.id === db.sessionUserId);
  if (!currentUser) throw new Error("Authentication required.");

  const idx = db.bookings.findIndex(
    (b) => b.reference_code === referenceCode || b.id === referenceCode
  );
  if (idx === -1) throw new Error("Reservation not found.");

  const booking = db.bookings[idx];
  const isAdmin = currentUser.roles.includes("admin");
  const isOwner = booking.user_id === currentUser.id;
  if (!isAdmin && !isOwner) throw new Error("Forbidden.");

  booking.status = isAdmin ? "cancelled" : "cancellation_requested";
  booking.cancellation_reason = reason;
  booking.updated_at = new Date().toISOString();
  db.bookings[idx] = booking;
  writeDb(db);
  return booking;
}

// =====================================================================
// AUTH & PROFILE (BROWSER SESSION)
// =====================================================================

export function clientGetCurrentUser(): UserProfile | null {
  const db = readDb();
  if (!db.sessionUserId) return null;
  const user = db.users.find((u) => u.id === db.sessionUserId);
  return user ? toPublicProfile(user) : null;
}

export function clientLogin(email: string, password: string): UserProfile {
  const db = readDb();
  const normalized = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === normalized);
  if (!user || user.password !== password) {
    throw new Error("Invalid email or password.");
  }
  db.sessionUserId = user.id;
  writeDb(db);
  notifyAuthChange();
  return toPublicProfile(user);
}

export function clientRegister(input: {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
  country?: string;
}): UserProfile {
  const db = readDb();
  const normalized = input.email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
    throw new Error("An account with this email already exists.");
  }
  const user: StoredUser = {
    id: uid("user"),
    email: normalized,
    full_name: input.full_name.trim(),
    phone: input.phone?.trim() || "",
    country: input.country?.trim() || "",
    roles: ["guest"],
    password: input.password,
    created_at: new Date().toISOString(),
  };
  db.users.push(user);
  db.sessionUserId = user.id;
  writeDb(db);
  notifyAuthChange();
  return toPublicProfile(user);
}

export function clientLogout(): void {
  const db = readDb();
  db.sessionUserId = null;
  writeDb(db);
  notifyAuthChange();
}

export function clientUpdateProfile(patch: {
  full_name: string;
  phone: string;
  country: string;
}): UserProfile {
  const db = readDb();
  if (!db.sessionUserId) throw new Error("Authentication required.");
  const user = db.users.find((u) => u.id === db.sessionUserId);
  if (!user) throw new Error("User not found.");
  user.full_name = patch.full_name.trim();
  user.phone = patch.phone.trim();
  user.country = patch.country.trim();
  writeDb(db);
  notifyAuthChange();
  return toPublicProfile(user);
}

// =====================================================================
// ADMIN OPERATIONS
// =====================================================================

function requireAdmin(db: AureliaBrowserDb): StoredUser {
  const user = db.users.find((u) => u.id === db.sessionUserId);
  if (!user || !user.roles.includes("admin")) {
    throw new Error("ADMIN_FORBIDDEN");
  }
  return user;
}

export function clientGetAdminOverview(): AdminOverviewStats {
  const db = readDb();
  requireAdmin(db);

  const today = new Date().toISOString().slice(0, 10);
  const in14Days = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  const statusBreakdown: Record<BookingStatus, number> = {
    pending_payment: 0,
    confirmed: 0,
    checked_in: 0,
    checked_out: 0,
    cancellation_requested: 0,
    cancelled: 0,
  };

  let totalRevenue = 0;
  let confirmedRevenue = 0;
  let upcomingCheckIns = 0;
  let upcomingCheckOuts = 0;
  let activeBookedRooms = 0;

  for (const b of db.bookings) {
    statusBreakdown[b.status] = (statusBreakdown[b.status] || 0) + 1;
    if (b.status !== "cancelled") totalRevenue += b.total_amount;
    if (b.payment_status === "paid" || b.status === "checked_out") {
      confirmedRevenue += b.total_amount;
    }
    if (b.status !== "cancelled" && b.check_in >= today && b.check_in <= in14Days) {
      upcomingCheckIns += 1;
    }
    if (b.status !== "cancelled" && b.check_out >= today && b.check_out <= in14Days) {
      upcomingCheckOuts += 1;
    }
    if (b.status !== "cancelled" && b.check_in <= in14Days && b.check_out > today) {
      activeBookedRooms += b.rooms_count;
    }
  }

  const activeRooms = db.rooms.filter((r) => r.is_active);
  const totalInventory = activeRooms.reduce((sum, r) => sum + r.total_inventory, 0);
  const occupancyRate =
    totalInventory > 0
      ? Math.min(100, Math.round((activeBookedRooms / totalInventory) * 100))
      : 0;

  return {
    totalReservations: db.bookings.length,
    upcomingCheckIns,
    upcomingCheckOuts,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    confirmedRevenue: Math.round(confirmedRevenue * 100) / 100,
    occupancyRate,
    activeRoomsCount: activeRooms.length,
    totalInventory,
    recentBookings: db.bookings.slice(0, 6),
    statusBreakdown,
  };
}

export function clientAdminListBookings(): Booking[] {
  const db = readDb();
  requireAdmin(db);
  return [...db.bookings].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function clientAdminUpdateBookingStatus(
  bookingId: string,
  status: BookingStatus,
  paymentStatus?: PaymentStatus
): Booking {
  const db = readDb();
  requireAdmin(db);
  const idx = db.bookings.findIndex((b) => b.id === bookingId);
  if (idx === -1) throw new Error("Booking not found.");
  db.bookings[idx].status = status;
  if (paymentStatus) db.bookings[idx].payment_status = paymentStatus;
  db.bookings[idx].updated_at = new Date().toISOString();
  writeDb(db);
  return db.bookings[idx];
}

export function clientAdminListRooms(): Room[] {
  const db = readDb();
  requireAdmin(db);
  return [...db.rooms].sort((a, b) => a.sort_order - b.sort_order);
}

export function clientAdminCreateRoom(input: {
  name: string;
  slug: string;
  category: RoomCategory;
  short_description: string;
  description: string;
  price_per_night: number;
  max_adults: number;
  max_children: number;
  total_inventory: number;
  size_sqm: number;
  bed_type: string;
  view_type: string;
  floor_range: string;
  highlights: string[];
  is_active: boolean;
  image_url?: string;
}): Room {
  const db = readDb();
  requireAdmin(db);
  if (db.rooms.some((r) => r.slug === input.slug)) {
    throw new Error("A room with this slug already exists.");
  }
  const id = uid("room");
  const room: Room = {
    id,
    slug: input.slug,
    name: input.name,
    category: input.category,
    short_description: input.short_description,
    description: input.description,
    price_per_night: input.price_per_night,
    max_adults: input.max_adults,
    max_children: input.max_children,
    total_inventory: input.total_inventory,
    size_sqm: input.size_sqm,
    bed_type: input.bed_type,
    view_type: input.view_type,
    floor_range: input.floor_range,
    highlights: input.highlights,
    is_active: input.is_active,
    sort_order: db.rooms.length + 1,
    images: [
      {
        id: uid("img"),
        room_id: id,
        url:
          input.image_url ||
          "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1600&q=85",
        alt: `${input.name} interior`,
        sort_order: 1,
        is_primary: true,
      },
    ],
    amenities: db.amenities.slice(0, 6),
  };
  db.rooms.push(room);
  writeDb(db);
  return room;
}

export function clientAdminUpdateRoom(
  roomId: string,
  patch: Partial<Pick<Room, "is_active" | "price_per_night" | "total_inventory">>
): Room {
  const db = readDb();
  requireAdmin(db);
  const idx = db.rooms.findIndex((r) => r.id === roomId);
  if (idx === -1) throw new Error("Room not found.");
  db.rooms[idx] = { ...db.rooms[idx], ...patch };
  writeDb(db);
  return db.rooms[idx];
}

export function clientAdminListGuests(): GuestSummary[] {
  const db = readDb();
  requireAdmin(db);

  const guests = new Map<string, GuestSummary>();
  const add = (g: {
    email: string;
    full_name?: string;
    phone?: string;
    country?: string;
    check_out?: string;
    total_amount?: number;
    status?: BookingStatus;
  }) => {
    const email = g.email.trim().toLowerCase();
    if (!email) return;
    const existing = guests.get(email) || {
      email,
      full_name: g.full_name || "",
      phone: g.phone || "",
      country: g.country || "",
      bookings_count: 0,
      total_spent: 0,
      last_stay: "—",
    };
    if (!existing.full_name && g.full_name) existing.full_name = g.full_name;
    if (!existing.phone && g.phone) existing.phone = g.phone;
    if (!existing.country && g.country) existing.country = g.country;
    if (g.check_out) {
      existing.bookings_count += 1;
      if (g.status !== "cancelled") existing.total_spent += Number(g.total_amount || 0);
      if (existing.last_stay === "—" || g.check_out > existing.last_stay) {
        existing.last_stay = g.check_out;
      }
    }
    guests.set(email, existing);
  };

  for (const u of db.users) add(u);
  for (const b of db.bookings) {
    add({
      email: b.guest.email,
      full_name: b.guest.full_name,
      phone: b.guest.phone,
      country: b.guest.country,
      check_out: b.check_out,
      total_amount: b.total_amount,
      status: b.status,
    });
  }

  return Array.from(guests.values()).sort((a, b) =>
    a.full_name.localeCompare(b.full_name)
  );
}
