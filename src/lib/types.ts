export type UserRole = "guest" | "admin";

export type RoomCategory = "deluxe" | "premium" | "executive" | "presidential";

export type BookingStatus =
  | "pending_payment"
  | "confirmed"
  | "checked_in"
  | "checked_out"
  | "cancellation_requested"
  | "cancelled";

export type PaymentMethod = "stripe" | "pay_at_hotel";

export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export interface Amenity {
  id: string;
  slug: string;
  name: string;
  icon: string;
  category: string;
}

export interface RoomImage {
  id: string;
  room_id: string;
  url: string;
  alt: string;
  sort_order: number;
  is_primary: boolean;
}

export interface Room {
  id: string;
  slug: string;
  name: string;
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
  sort_order: number;
  images: RoomImage[];
  amenities: Amenity[];
  available_count?: number;
}

export interface HotelService {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  pricing_type: "per_stay" | "per_night" | "per_guest";
  is_active: boolean;
  sort_order: number;
}

export interface BookingGuest {
  id: string;
  booking_id: string;
  full_name: string;
  email: string;
  phone: string;
  country: string;
  is_primary: boolean;
}

export interface BookingServiceItem {
  id: string;
  booking_id: string;
  service_id: string;
  service_name_snapshot: string;
  unit_price_snapshot: number;
  pricing_type_snapshot: "per_stay" | "per_night" | "per_guest";
  quantity: number;
  total_price: number;
}

export interface PaymentRecord {
  id: string;
  booking_id: string;
  provider: PaymentMethod;
  provider_session_id: string | null;
  provider_payment_intent_id: string | null;
  amount: number;
  currency: string;
  status: "pending" | "succeeded" | "failed" | "refunded";
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  reference_code: string;
  user_id: string | null;
  room_id: string;
  room_name?: string;
  room_slug?: string;
  room_image?: string;
  check_in: string;
  check_out: string;
  nights: number;
  rooms_count: number;
  adults: number;
  children: number;
  room_rate_snapshot: number;
  room_subtotal: number;
  services_subtotal: number;
  service_charge: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  status: BookingStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  special_requests: string;
  cancellation_reason: string | null;
  guest: BookingGuest;
  services: BookingServiceItem[];
  payments?: PaymentRecord[];
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  country: string;
  roles: UserRole[];
  created_at: string;
}

export interface PricingBreakdown {
  nights: number;
  rooms_count: number;
  room_rate: number;
  room_subtotal: number;
  services: Array<{
    service_id: string;
    name: string;
    pricing_type: "per_stay" | "per_night" | "per_guest";
    unit_price: number;
    quantity: number;
    total_price: number;
  }>;
  services_subtotal: number;
  service_charge_rate: number;
  service_charge: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
}

export interface AdminOverviewStats {
  totalReservations: number;
  upcomingCheckIns: number;
  upcomingCheckOuts: number;
  totalRevenue: number;
  confirmedRevenue: number;
  occupancyRate: number;
  activeRoomsCount: number;
  totalInventory: number;
  recentBookings: Booking[];
  statusBreakdown: Record<BookingStatus, number>;
}
