import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from "@/lib/env";
import {
  calculateBookingPricing,
  generateReferenceCode,
  validateGuestCapacity,
  validateStayDates,
} from "@/lib/pricing";
import { hashPassword, verifyPassword } from "@/lib/auth/session";
import type {
  AdminOverviewStats,
  Booking,
  BookingStatus,
  HotelService,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Room,
  RoomCategory,
  UserProfile,
} from "@/lib/types";
import {
  getLocalAvailableRoomCount,
  readLocalDb,
  toPublicProfile,
  updateLocalBookingStatus,
  withLocalTransaction,
} from "./local-store";

function getSupabaseAdmin() {
  const url = getSupabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured.");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getSupabasePublic() {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();
  if (!url || !key) {
    throw new Error("Supabase URL and anon key are not configured.");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function getSupabaseUserProfile(userId: string): Promise<UserProfile | null> {
  const supabase = getSupabaseAdmin();
  const [{ data: profile, error: profileError }, { data: roleRows, error: rolesError }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id,email,full_name,phone,country,created_at")
        .eq("id", userId)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);

  if (profileError) throw new Error(profileError.message);
  if (rolesError) throw new Error(rolesError.message);
  if (!profile) return null;

  const roles = (roleRows || [])
    .map((row) => row.role)
    .filter((role): role is "guest" | "admin" => role === "guest" || role === "admin");

  return {
    id: profile.id,
    email: profile.email,
    full_name: profile.full_name || "",
    phone: profile.phone || "",
    country: profile.country || "",
    roles,
    created_at: profile.created_at,
  };
}

// =====================================================================
// ROOMS & SERVICES
// =====================================================================

export async function listRooms(options?: {
  includeInactive?: boolean;
  checkIn?: string;
  checkOut?: string;
}): Promise<Room[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("rooms")
      .select("*, images:room_images(*), room_amenities(amenity:amenities(*))")
      .order("sort_order", { ascending: true });

    if (!options?.includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const rooms: Room[] = (data || []).map((row) => ({
      ...row,
      price_per_night: Number(row.price_per_night),
      images: (row.images || []).sort(
        (a: { sort_order: number }, b: { sort_order: number }) =>
          a.sort_order - b.sort_order
      ),
      amenities: (row.room_amenities || [])
        .map((ra: { amenity: unknown }) => ra.amenity)
        .filter(Boolean),
    }));

    if (options?.checkIn && options?.checkOut) {
      const { data: overlapping } = await supabase
        .from("bookings")
        .select("room_id, rooms_count")
        .neq("status", "cancelled")
        .lt("check_in", options.checkOut)
        .gt("check_out", options.checkIn);

      const countMap = new Map<string, number>();
      for (const b of overlapping || []) {
        countMap.set(b.room_id, (countMap.get(b.room_id) || 0) + b.rooms_count);
      }
      return rooms.map((r) => ({
        ...r,
        available_count: Math.max(0, r.total_inventory - (countMap.get(r.id) || 0)),
      }));
    }

    return rooms;
  }

  const db = readLocalDb();
  let rooms = db.rooms
    .filter((r) => options?.includeInactive || r.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  if (options?.checkIn && options?.checkOut) {
    rooms = rooms.map((room) => ({
      ...room,
      available_count: getLocalAvailableRoomCount(
        db,
        room,
        options.checkIn as string,
        options.checkOut as string
      ),
    }));
  }

  return rooms;
}

export async function getRoomBySlugOrId(identifier: string): Promise<Room | null> {
  const rooms = await listRooms({ includeInactive: true });
  return (
    rooms.find((r) => r.slug === identifier || r.id === identifier) ?? null
  );
}

export async function listHotelServices(): Promise<HotelService[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("hotel_services")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map((s) => ({ ...s, price: Number(s.price) }));
  }

  const db = readLocalDb();
  return db.services
    .filter((s) => s.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export async function createRoomRecord(input: {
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
}): Promise<Room> {
  const fallbackImage =
    input.image_url && input.image_url.length > 0
      ? input.image_url
      : "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1600&q=85";

  return withLocalTransaction((db) => {
    if (db.rooms.some((r) => r.slug === input.slug)) {
      throw new Error("A room with this slug already exists.");
    }
    const id = `room-${crypto.randomUUID().slice(0, 8)}`;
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
          id: `img-${crypto.randomUUID().slice(0, 8)}`,
          room_id: id,
          url: fallbackImage,
          alt: `${input.name} interior`,
          sort_order: 1,
          is_primary: true,
        },
      ],
      amenities: db.amenities.slice(0, 6),
    };
    db.rooms.push(room);
    return room;
  });
}

export async function updateRoomRecord(
  roomId: string,
  patch: Partial<{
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
    image_url: string;
  }>
): Promise<Room> {
  return withLocalTransaction((db) => {
    const idx = db.rooms.findIndex((r) => r.id === roomId);
    if (idx === -1) throw new Error("Room not found.");
    const current = db.rooms[idx];
    const updated: Room = {
      ...current,
      ...patch,
    };
    if (patch.image_url && patch.image_url.length > 0) {
      if (updated.images.length > 0) {
        updated.images[0] = { ...updated.images[0], url: patch.image_url };
      } else {
        updated.images = [
          {
            id: `img-${crypto.randomUUID().slice(0, 8)}`,
            room_id: roomId,
            url: patch.image_url,
            alt: `${updated.name} interior`,
            sort_order: 1,
            is_primary: true,
          },
        ];
      }
    }
    db.rooms[idx] = updated;
    return updated;
  });
}

// =====================================================================
// BOOKINGS (ATOMIC, SERVER-SIDE PRICED)
// =====================================================================

export async function createAtomicBooking(input: {
  room_id: string;
  user_id: string | null;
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
}): Promise<Booking> {
  const dateCheck = validateStayDates(input.check_in, input.check_out);
  if (!dateCheck.valid) {
    throw new Error(dateCheck.error);
  }

  return withLocalTransaction((db) => {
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

    const available = getLocalAvailableRoomCount(
      db,
      room,
      input.check_in,
      input.check_out
    );
    if (available < input.rooms_count) {
      throw new Error(
        `Only ${available} ${room.name}${available === 1 ? "" : "s"} remaining for those dates.`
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
    const bookingId = `bk-${crypto.randomUUID()}`;
    const ref = generateReferenceCode();

    const status: BookingStatus =
      input.payment_method === "pay_at_hotel" ? "confirmed" : "pending_payment";
    const paymentStatus: PaymentStatus =
      input.payment_method === "pay_at_hotel" ? "pending" : "unpaid";

    const booking: Booking = {
      id: bookingId,
      reference_code: ref,
      user_id: input.user_id,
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
      status,
      payment_method: input.payment_method,
      payment_status: paymentStatus,
      special_requests: input.guest.special_requests || "",
      cancellation_reason: null,
      guest: {
        id: `bg-${crypto.randomUUID().slice(0, 8)}`,
        booking_id: bookingId,
        full_name: input.guest.full_name,
        email: input.guest.email,
        phone: input.guest.phone,
        country: input.guest.country,
        is_primary: true,
      },
      services: pricing.services.map((s) => ({
        id: `bs-${crypto.randomUUID().slice(0, 8)}`,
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

    db.payments.push({
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      booking_id: bookingId,
      provider: input.payment_method,
      provider_session_id: null,
      provider_payment_intent_id: null,
      amount: pricing.total_amount,
      currency: pricing.currency,
      status: "pending",
      metadata: { source: "booking_created" },
      created_at: now,
      updated_at: now,
    });

    return booking;
  });
}

export async function getBookingByReference(
  referenceCode: string
): Promise<Booking | null> {
  const db = readLocalDb();
  const booking = db.bookings.find(
    (b) => b.reference_code === referenceCode || b.id === referenceCode
  );
  if (!booking) return null;
  const payments = db.payments.filter((p) => p.booking_id === booking.id);
  return { ...booking, payments };
}

export async function listBookingsForUser(userId: string): Promise<Booking[]> {
  const db = readLocalDb();
  return db.bookings
    .filter((b) => b.user_id === userId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function listAllBookings(filters?: {
  status?: string;
  search?: string;
}): Promise<Booking[]> {
  const db = readLocalDb();
  let rows = [...db.bookings];

  if (filters?.status && filters.status !== "all") {
    rows = rows.filter((b) => b.status === filters.status);
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (b) =>
        b.reference_code.toLowerCase().includes(q) ||
        b.guest.full_name.toLowerCase().includes(q) ||
        b.guest.email.toLowerCase().includes(q) ||
        (b.room_name || "").toLowerCase().includes(q)
    );
  }
  return rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function changeBookingStatus(
  bookingId: string,
  status: BookingStatus,
  paymentStatus?: PaymentStatus,
  cancellationReason?: string
): Promise<Booking | null> {
  return withLocalTransaction((db) =>
    updateLocalBookingStatus(db, bookingId, status, paymentStatus, cancellationReason)
  );
}

// =====================================================================
// PAYMENTS & WEBHOOK IDEMPOTENCY
// =====================================================================

export async function attachStripeSessionToBooking(
  bookingId: string,
  sessionId: string
): Promise<void> {
  await withLocalTransaction((db) => {
    const now = new Date().toISOString();
    const payment = db.payments.find(
      (p) => p.booking_id === bookingId && p.provider === "stripe"
    );
    if (payment) {
      payment.provider_session_id = sessionId;
      payment.updated_at = now;
    } else {
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking) return;
      const rec: PaymentRecord = {
        id: `pay-${crypto.randomUUID().slice(0, 8)}`,
        booking_id: bookingId,
        provider: "stripe",
        provider_session_id: sessionId,
        provider_payment_intent_id: null,
        amount: booking.total_amount,
        currency: booking.currency,
        status: "pending",
        metadata: {},
        created_at: now,
        updated_at: now,
      };
      db.payments.push(rec);
    }
  });
}

export async function processStripeWebhookIdempotent(params: {
  eventId: string;
  bookingId: string;
  paymentIntentId: string | null;
  outcome: "succeeded" | "failed";
}): Promise<{ duplicate: boolean; booking: Booking | null }> {
  return withLocalTransaction((db) => {
    if (db.processed_webhook_events.includes(params.eventId)) {
      const existing =
        db.bookings.find((b) => b.id === params.bookingId) ?? null;
      return { duplicate: true, booking: existing };
    }

    db.processed_webhook_events.push(params.eventId);
    const now = new Date().toISOString();

    const payment = db.payments.find((p) => p.booking_id === params.bookingId);
    if (payment) {
      payment.status = params.outcome;
      payment.provider_payment_intent_id = params.paymentIntentId;
      payment.updated_at = now;
    }

    const updated =
      params.outcome === "succeeded"
        ? updateLocalBookingStatus(db, params.bookingId, "confirmed", "paid")
        : updateLocalBookingStatus(
            db,
            params.bookingId,
            "pending_payment",
            "failed"
          );

    return { duplicate: false, booking: updated };
  });
}

// =====================================================================
// AUTH & USERS (SUPABASE AUTH IN PRODUCTION, LOCAL STORE IN DEVELOPMENT)
// =====================================================================

export async function authenticateUser(
  email: string,
  password: string
): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabasePublic();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) return null;

    const profile = await getSupabaseUserProfile(data.user.id);
    if (!profile) {
      throw new Error("Your account profile is missing. Please contact the hotel administrator.");
    }
    return profile;
  }

  const db = readLocalDb();
  const normalized = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) return null;
  if (!verifyPassword(password, user.password_hash)) return null;
  return toPublicProfile(user);
}

export async function registerUser(input: {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
  country?: string;
}): Promise<UserProfile> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const normalized = input.email.trim().toLowerCase();
    const { data, error } = await supabase.auth.admin.createUser({
      email: normalized,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        full_name: input.full_name.trim(),
        phone: input.phone?.trim() || "",
        country: input.country?.trim() || "",
      },
    });

    if (error) {
      if (error.message.toLowerCase().includes("already")) {
        throw new Error("An account with this email already exists.");
      }
      throw new Error(error.message);
    }
    if (!data.user) throw new Error("Supabase did not return the newly created user.");

    const userId = data.user.id;
    const profilePayload = {
      id: userId,
      email: normalized,
      full_name: input.full_name.trim(),
      phone: input.phone?.trim() || "",
      country: input.country?.trim() || "",
    };

    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(profilePayload, { onConflict: "id" });
    if (profileError) {
      await supabase.auth.admin.deleteUser(userId);
      throw new Error(profileError.message);
    }

    const { error: roleError } = await supabase
      .from("user_roles")
      .upsert({ user_id: userId, role: "guest" }, { onConflict: "user_id,role" });
    if (roleError) {
      await supabase.auth.admin.deleteUser(userId);
      throw new Error(roleError.message);
    }

    const profile = await getSupabaseUserProfile(userId);
    if (!profile) throw new Error("Account created, but its profile could not be loaded.");
    return profile;
  }

  return withLocalTransaction((db) => {
    const normalized = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error("An account with this email already exists.");
    }
    const user = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      email: normalized,
      full_name: input.full_name.trim(),
      phone: input.phone?.trim() || "",
      country: input.country?.trim() || "",
      roles: ["guest" as const],
      password_hash: hashPassword(input.password),
      created_at: new Date().toISOString(),
    };
    db.users.push(user);
    return toPublicProfile(user);
  });
}

export async function getUserProfileById(
  userId: string
): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) return getSupabaseUserProfile(userId);

  const db = readLocalDb();
  const user = db.users.find((u) => u.id === userId);
  return user ? toPublicProfile(user) : null;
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

export async function listGuestsSummary(): Promise<GuestSummary[]> {
  const guests = new Map<string, GuestSummary>();

  const addGuest = (guest: {
    email: string;
    full_name?: string | null;
    phone?: string | null;
    country?: string | null;
    check_out?: string | null;
    total_amount?: number | string | null;
    status?: string | null;
  }) => {
    const email = guest.email.trim().toLowerCase();
    if (!email) return;

    const existing = guests.get(email) || {
      email,
      full_name: guest.full_name || "",
      phone: guest.phone || "",
      country: guest.country || "",
      bookings_count: 0,
      total_spent: 0,
      last_stay: "—",
    };

    if (!existing.full_name && guest.full_name)
      existing.full_name = guest.full_name;

    if (!existing.phone && guest.phone)
      existing.phone = guest.phone;

    if (!existing.country && guest.country)
      existing.country = guest.country;

    if (guest.check_out) {
      existing.bookings_count += 1;

      if (guest.status !== "cancelled") {
        existing.total_spent += Number(guest.total_amount || 0);
      }

      if (
        existing.last_stay === "—" ||
        guest.check_out > existing.last_stay
      ) {
        existing.last_stay = guest.check_out;
      }
    }

    guests.set(email, existing);
  };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();

    const [
      { data: profiles, error: profilesError },
      { data: bookingGuests, error: bookingsError },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("email,full_name,phone,country")
        .order("created_at", { ascending: false }),

      supabase
        .from("booking_guests")
        .select(
          "email,full_name,phone,country,booking:bookings(check_out,total_amount,status)"
        )
        .eq("is_primary", true),
    ]);

    if (profilesError) throw new Error(profilesError.message);
    if (bookingsError) throw new Error(bookingsError.message);

    for (const profile of profiles || []) {
      addGuest(profile);
    }

    for (const row of bookingGuests || []) {
      const booking = row.booking as unknown as {
        check_out?: string;
        total_amount?: number | string;
        status?: string;
      } | null;

      addGuest({
        email: row.email,
        full_name: row.full_name,
        phone: row.phone,
        country: row.country,
        check_out: booking?.check_out,
        total_amount: booking?.total_amount,
        status: booking?.status,
      });
    }
  } else {
    const db = readLocalDb();

    for (const user of db.users) {
      addGuest(user);
    }

    for (const booking of db.bookings) {
      addGuest({
        email: booking.guest.email,
        full_name: booking.guest.full_name,
        phone: booking.guest.phone,
        country: booking.guest.country,
        check_out: booking.check_out,
        total_amount: booking.total_amount,
        status: booking.status,
      });
    }
  }

  return [...guests.values()].sort((a, b) =>
    a.full_name.localeCompare(b.full_name)
  );
}

export async function updateUserProfileById(
  userId: string,
  patch: { full_name: string; phone: string; country: string }
): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: patch.full_name,
        phone: patch.phone,
        country: patch.country,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);
    if (error) throw new Error(error.message);
    return getSupabaseUserProfile(userId);
  }

  return withLocalTransaction((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;
    user.full_name = patch.full_name;
    user.phone = patch.phone;
    user.country = patch.country;
    return toPublicProfile(user);
  });
}

// =====================================================================
// ADMIN OVERVIEW
// =====================================================================

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const db = readLocalDb();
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
    if (b.status !== "cancelled") {
      totalRevenue += b.total_amount;
    }
    if (b.payment_status === "paid" || b.status === "checked_out") {
      confirmedRevenue += b.total_amount;
    }
    if (
      b.status !== "cancelled" &&
      b.check_in >= today &&
      b.check_in <= in14Days
    ) {
      upcomingCheckIns += 1;
    }
    if (
      b.status !== "cancelled" &&
      b.check_out >= today &&
      b.check_out <= in14Days
    ) {
      upcomingCheckOuts += 1;
    }
    if (
      b.status !== "cancelled" &&
      b.check_in <= in14Days &&
      b.check_out > today
    ) {
      activeBookedRooms += b.rooms_count;
    }
  }

  const activeRooms = db.rooms.filter((r) => r.is_active);
  const totalInventory = activeRooms.reduce(
    (sum, r) => sum + r.total_inventory,
    0
  );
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
