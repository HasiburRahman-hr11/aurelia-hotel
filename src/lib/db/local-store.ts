import fs from "fs";
import path from "path";
import crypto from "crypto";
import { hashPassword } from "@/lib/auth/session";
import type {
  Amenity,
  Booking,
  BookingStatus,
  HotelService,
  PaymentRecord,
  PaymentStatus,
  Room,
  UserProfile,
  UserRole,
} from "@/lib/types";
import { SEED_AMENITIES, SEED_ROOMS, SEED_SERVICES } from "./seed-data";

export interface LocalUserRecord extends UserProfile {
  password_hash: string;
}

export interface LocalDatabase {
  users: LocalUserRecord[];
  rooms: Room[];
  amenities: Amenity[];
  services: HotelService[];
  bookings: Booking[];
  payments: PaymentRecord[];
  processed_webhook_events: string[];
}

const DB_FILE = path.join(process.cwd(), ".aurelia-local-db.json");

function createInitialDb(): LocalDatabase {
  const now = new Date().toISOString();
  const futureCheckIn = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const futureCheckOut = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

  return {
    users: [
      {
        id: "user-admin-1",
        email: "admin@aurelia.hotel",
        full_name: "Elena Rostova",
        phone: "+41 44 555 0100",
        country: "Switzerland",
        roles: ["admin", "guest"],
        password_hash: hashPassword("AureliaAdmin!2026"),
        created_at: now,
      },
      {
        id: "user-guest-1",
        email: "guest@aurelia.hotel",
        full_name: "Julian Vance",
        phone: "+1 212 555 0194",
        country: "United States",
        roles: ["guest"],
        password_hash: hashPassword("AureliaGuest!2026"),
        created_at: now,
      },
    ],
    rooms: structuredClone(SEED_ROOMS),
    amenities: structuredClone(SEED_AMENITIES),
    services: structuredClone(SEED_SERVICES),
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
        special_requests: "High floor overlooking the harbor, sparkling water on arrival.",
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
    payments: [],
    processed_webhook_events: [],
  };
}

function ensureDbFile(): LocalDatabase {
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(raw) as LocalDatabase;
  } catch {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

export function readLocalDb(): LocalDatabase {
  return ensureDbFile();
}

export function writeLocalDb(db: LocalDatabase): void {
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
}

// Simple async lock to serialize atomic mutations (prevents concurrent double-booking)
let writeQueue: Promise<unknown> = Promise.resolve();

export function withLocalTransaction<T>(fn: (db: LocalDatabase) => T): Promise<T> {
  const run = writeQueue.then(() => {
    const db = readLocalDb();
    const result = fn(db);
    writeLocalDb(db);
    return result;
  });
  writeQueue = run.catch(() => {});
  return run;
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

export function getLocalAvailableRoomCount(
  db: LocalDatabase,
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

export function updateLocalBookingStatus(
  db: LocalDatabase,
  bookingId: string,
  status: BookingStatus,
  paymentStatus?: PaymentStatus,
  cancellationReason?: string
): Booking | null {
  const idx = db.bookings.findIndex((b) => b.id === bookingId);
  if (idx === -1) return null;
  const current = db.bookings[idx];
  current.status = status;
  if (paymentStatus) current.payment_status = paymentStatus;
  if (cancellationReason !== undefined) {
    current.cancellation_reason = cancellationReason;
  }
  current.updated_at = new Date().toISOString();
  db.bookings[idx] = current;
  return current;
}

export function toPublicProfile(user: LocalUserRecord): UserProfile {
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    country: user.country,
    roles: user.roles as UserRole[],
    created_at: user.created_at,
  };
}
