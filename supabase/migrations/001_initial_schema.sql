-- =====================================================================
-- AURELIA — BEYOND THE ORDINARY
-- Initial Relational Schema, RLS Policies, and Atomic Booking Function
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. PROFILES & ROLES
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  country text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('guest', 'admin')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- ---------------------------------------------------------------------
-- 2. ROOMS, IMAGES, AMENITIES
-- ---------------------------------------------------------------------
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('deluxe', 'premium', 'executive', 'presidential')),
  short_description text not null,
  description text not null,
  price_per_night numeric(10, 2) not null check (price_per_night > 0),
  max_adults int not null default 2 check (max_adults >= 1),
  max_children int not null default 1 check (max_children >= 0),
  total_inventory int not null default 4 check (total_inventory >= 0),
  size_sqm int not null check (size_sqm > 0),
  bed_type text not null,
  view_type text not null,
  floor_range text not null default '12 - 20',
  highlights text[] not null default '{}',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_rooms_slug on public.rooms(slug);
create index if not exists idx_rooms_active on public.rooms(is_active, sort_order);

create table if not exists public.room_images (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  url text not null,
  alt text not null,
  sort_order int not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_room_images_room on public.room_images(room_id, sort_order);

create table if not exists public.amenities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  icon text not null default 'sparkles',
  category text not null default 'room'
);

create table if not exists public.room_amenities (
  room_id uuid not null references public.rooms(id) on delete cascade,
  amenity_id uuid not null references public.amenities(id) on delete cascade,
  primary key (room_id, amenity_id)
);

-- ---------------------------------------------------------------------
-- 3. HOTEL EXTRA SERVICES
-- ---------------------------------------------------------------------
create table if not exists public.hotel_services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  price numeric(10, 2) not null check (price >= 0),
  pricing_type text not null check (pricing_type in ('per_stay', 'per_night', 'per_guest')),
  is_active boolean not null default true,
  sort_order int not null default 0
);

-- ---------------------------------------------------------------------
-- 4. BOOKINGS, GUESTS, SERVICES
-- ---------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  room_id uuid not null references public.rooms(id) on delete restrict,
  check_in date not null,
  check_out date not null,
  nights int not null check (nights >= 1 and nights <= 30),
  rooms_count int not null default 1 check (rooms_count >= 1 and rooms_count <= 5),
  adults int not null check (adults >= 1),
  children int not null default 0 check (children >= 0),
  room_rate_snapshot numeric(10, 2) not null,
  room_subtotal numeric(10, 2) not null,
  services_subtotal numeric(10, 2) not null default 0,
  service_charge numeric(10, 2) not null default 0,
  tax_amount numeric(10, 2) not null default 0,
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  currency text not null default 'USD',
  status text not null check (status in ('pending_payment', 'confirmed', 'checked_in', 'checked_out', 'cancellation_requested', 'cancelled')),
  payment_method text not null check (payment_method in ('stripe', 'pay_at_hotel')),
  payment_status text not null check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  special_requests text not null default '',
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_dates check (check_out > check_in)
);

create index if not exists idx_bookings_room_dates on public.bookings(room_id, check_in, check_out);
create index if not exists idx_bookings_user on public.bookings(user_id, created_at desc);
create index if not exists idx_bookings_ref on public.bookings(reference_code);
create index if not exists idx_bookings_status on public.bookings(status);

create table if not exists public.booking_guests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  country text not null,
  is_primary boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.booking_services (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  service_id uuid not null references public.hotel_services(id) on delete restrict,
  service_name_snapshot text not null,
  unit_price_snapshot numeric(10, 2) not null,
  pricing_type_snapshot text not null,
  quantity int not null default 1 check (quantity >= 1),
  total_price numeric(10, 2) not null
);

-- ---------------------------------------------------------------------
-- 5. PAYMENTS & WEBHOOK IDEMPOTENCY
-- ---------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  provider text not null check (provider in ('stripe', 'pay_at_hotel')),
  provider_session_id text,
  provider_payment_intent_id text,
  amount numeric(10, 2) not null,
  currency text not null default 'USD',
  status text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_booking on public.payments(booking_id);
create index if not exists idx_payments_session on public.payments(provider_session_id);

create table if not exists public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. HELPER FUNCTION FOR ADMIN CHECK
-- ---------------------------------------------------------------------
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = uid and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------
-- 7. ATOMIC RESERVATION FUNCTION (PREVENTS DOUBLE BOOKING)
-- ---------------------------------------------------------------------
create or replace function public.create_booking_atomic(
  p_room_id uuid,
  p_user_id uuid,
  p_reference_code text,
  p_check_in date,
  p_check_out date,
  p_nights int,
  p_rooms_count int,
  p_adults int,
  p_children int,
  p_room_rate numeric,
  p_room_subtotal numeric,
  p_services_subtotal numeric,
  p_service_charge numeric,
  p_tax_amount numeric,
  p_total_amount numeric,
  p_payment_method text,
  p_special_requests text,
  p_guest_name text,
  p_guest_email text,
  p_guest_phone text,
  p_guest_country text
)
returns public.bookings
language plpgsql
security definer
as $$
declare
  v_inventory int;
  v_booked int;
  v_booking public.bookings;
  v_status text;
  v_payment_status text;
begin
  -- Lock room row to serialize concurrent reservations for this room
  select total_inventory into v_inventory
  from public.rooms
  where id = p_room_id and is_active = true
  for update;

  if not found then
    raise exception 'ROOM_NOT_AVAILABLE';
  end if;

  select coalesce(sum(rooms_count), 0) into v_booked
  from public.bookings
  where room_id = p_room_id
    and status not in ('cancelled')
    and check_in < p_check_out
    and check_out > p_check_in;

  if v_booked + p_rooms_count > v_inventory then
    raise exception 'INSUFFICIENT_INVENTORY';
  end if;

  if p_payment_method = 'pay_at_hotel' then
    v_status := 'confirmed';
    v_payment_status := 'pending';
  else
    v_status := 'pending_payment';
    v_payment_status := 'unpaid';
  end if;

  insert into public.bookings (
    reference_code, user_id, room_id, check_in, check_out, nights,
    rooms_count, adults, children, room_rate_snapshot, room_subtotal,
    services_subtotal, service_charge, tax_amount, total_amount,
    status, payment_method, payment_status, special_requests
  ) values (
    p_reference_code, p_user_id, p_room_id, p_check_in, p_check_out, p_nights,
    p_rooms_count, p_adults, p_children, p_room_rate, p_room_subtotal,
    p_services_subtotal, p_service_charge, p_tax_amount, p_total_amount,
    v_status, p_payment_method, v_payment_status, coalesce(p_special_requests, '')
  ) returning * into v_booking;

  insert into public.booking_guests (
    booking_id, full_name, email, phone, country, is_primary
  ) values (
    v_booking.id, p_guest_name, p_guest_email, p_guest_phone, p_guest_country, true
  );

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY POLICIES
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_images enable row level security;
alter table public.amenities enable row level security;
alter table public.room_amenities enable row level security;
alter table public.hotel_services enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_guests enable row level security;
alter table public.booking_services enable row level security;
alter table public.payments enable row level security;

-- Public catalog reads
create policy "Public can read active rooms" on public.rooms for select using (is_active = true or public.is_admin(auth.uid()));
create policy "Public can read room images" on public.room_images for select using (true);
create policy "Public can read amenities" on public.amenities for select using (true);
create policy "Public can read room amenities" on public.room_amenities for select using (true);
create policy "Public can read hotel services" on public.hotel_services for select using (is_active = true or public.is_admin(auth.uid()));

-- Profiles
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id or public.is_admin(auth.uid()));
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- User roles
create policy "Users read own roles" on public.user_roles for select using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "Admins manage roles" on public.user_roles for all using (public.is_admin(auth.uid()));

-- Admin catalog management
create policy "Admins manage rooms" on public.rooms for all using (public.is_admin(auth.uid()));
create policy "Admins manage room images" on public.room_images for all using (public.is_admin(auth.uid()));
create policy "Admins manage amenities" on public.amenities for all using (public.is_admin(auth.uid()));
create policy "Admins manage room amenities" on public.room_amenities for all using (public.is_admin(auth.uid()));
create policy "Admins manage hotel services" on public.hotel_services for all using (public.is_admin(auth.uid()));

-- Bookings: strict isolation
create policy "Users read own bookings" on public.bookings for select using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "Admins update bookings" on public.bookings for update using (public.is_admin(auth.uid()));
create policy "Users read own booking guests" on public.booking_guests for select using (
  exists (select 1 from public.bookings b where b.id = booking_id and (b.user_id = auth.uid() or public.is_admin(auth.uid())))
);
create policy "Users read own booking services" on public.booking_services for select using (
  exists (select 1 from public.bookings b where b.id = booking_id and (b.user_id = auth.uid() or public.is_admin(auth.uid())))
);
create policy "Users read own payments" on public.payments for select using (
  exists (select 1 from public.bookings b where b.id = booking_id and (b.user_id = auth.uid() or public.is_admin(auth.uid())))
);
