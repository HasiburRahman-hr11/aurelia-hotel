-- =====================================================================
-- AURELIA — SEED DATA
-- Realistic luxury rooms, amenities, hotel services, and imagery
-- =====================================================================

-- Amenities
insert into public.amenities (slug, name, icon, category) values
  ('king-bed', 'Italian Linen King Bed', 'bed', 'comfort'),
  ('rain-shower', 'Marble Rain Shower', 'droplets', 'bath'),
  ('soaking-tub', 'Freestanding Soaking Tub', 'bath', 'bath'),
  ('panoramic-balcony', 'Private Panoramic Balcony', 'wind', 'view'),
  ('butler-service', '24-Hour Butler Service', 'bell-concierge', 'service'),
  ('champagne-bar', 'Curated Champagne Bar', 'wine', 'dining'),
  ('espresso-atelier', 'Artisan Espresso Atelier', 'coffee', 'dining'),
  ('smart-lighting', 'Ambient Lighting & Sound', 'sliders', 'tech'),
  ('high-speed-wifi', 'Private Fiber Wi-Fi', 'wifi', 'tech'),
  ('private-lounge', 'Separate Living Salon', 'sofa', 'space'),
  ('private-terrace', 'Skyline Infinity Terrace', 'sun', 'view'),
  ('spa-access', 'Private Thermal Spa Access', 'sparkles', 'wellness')
on conflict (slug) do nothing;

-- Rooms
insert into public.rooms (
  slug, name, category, short_description, description,
  price_per_night, max_adults, max_children, total_inventory, size_sqm,
  bed_type, view_type, floor_range, highlights, sort_order
) values
(
  'deluxe-king-room',
  'Deluxe King Room',
  'deluxe',
  'Sculpted limestone interiors paired with floor-to-ceiling twilight vistas.',
  'Designed as a serene nocturnal sanctuary, the Deluxe King Room balances travertine stonework, brushed champagne brass, and hand-loomed Italian linens. A cantilevered reading alcove frames sweeping city horizons, while the spa-inspired bathroom offers a monolithic marble rain shower and heated stone floors.',
  680.00, 2, 1, 6, 54,
  '1 Emperor King Bed', 'City & Courtyard View', 'Floors 8 – 14',
  array['Floor-to-ceiling acoustic glazing', 'Heated Calacatta marble bathroom', 'Automated blackout drapery', 'Curated evening turndown ritual'],
  1
),
(
  'premium-room',
  'Premium Room',
  'premium',
  'Elevated corner residences bathed in warm amber light with private loggia.',
  'Occupying the upper corner wings of Aurelia, the Premium Room expands spatial calm with a deep recessed loggia overlooking the illuminated infinity pool and harbor. Warm smoked oak millwork, custom sculptural lighting, and a freestanding soaking tub invite effortless rest from dusk until dawn.',
  940.00, 3, 1, 5, 72,
  '1 Emperor King or Twin Grand Beds', 'Harbor & Pool View', 'Floors 15 – 22',
  array['Corner wrap-around glazing', 'Private furnished loggia', 'Freestanding sculptural soaking tub', 'Complimentary thermal spa entry'],
  2
),
(
  'executive-suite',
  'Executive Suite',
  'executive',
  'A residential suite featuring a private salon, dining alcove, and butler pantry.',
  'Crafted for discerning travelers seeking both privacy and ceremony, the Executive Suite pairs an expansive living salon with a tranquil master chamber. Entertain around a monolithic dark-marble dining table, enjoy seamless private butler service, and step onto your wide panoramic terrace suspended above the skyline.',
  1580.00, 4, 2, 4, 118,
  '1 Emperor King Bed + Lounge Daybed', 'Panoramic Skyline View', 'Floors 23 – 30',
  array['Dedicated 24-hour butler service', 'Separate salon & dining alcove', 'Walk-in cedar dressing gallery', 'Chauffeur arrival transfer option'],
  3
),
(
  'presidential-suite',
  'Presidential Suite',
  'presidential',
  'The crown jewel of Aurelia — dual terraces, private spa chamber, and salon.',
  'Spanning the entire southern wing of the pinnacle floor, the Presidential Suite redefines five-star residency. Floor-to-ceiling architectural glass reveals 270-degree horizons, complemented by a private limestone soaking terrace, grand fireplace salon, curated wine vault, dedicated dining suite for eight, and discreet round-the-clock estate concierge.',
  4200.00, 6, 3, 2, 265,
  '2 Emperor King Bedrooms', '270° Crown Horizon View', 'Floor 34 — Penthouse Wing',
  array['Entire south penthouse wing', 'Private outdoor terrace & plunge pool', 'In-suite thermal sauna & massage room', 'Dedicated butler & private chef on call'],
  4
)
on conflict (slug) do nothing;

-- Room Images
insert into public.room_images (room_id, url, alt, sort_order, is_primary)
select r.id, v.url, v.alt, v.sort_order, v.is_primary
from public.rooms r
join (values
  ('deluxe-king-room', 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1600&q=85', 'Deluxe King Room bedroom interior', 1, true),
  ('deluxe-king-room', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=80', 'Deluxe King Room warm lighting detail', 2, false),
  ('deluxe-king-room', 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=80', 'Deluxe King marble bathroom', 3, false),
  ('premium-room', 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1600&q=85', 'Premium Room architectural sanctuary', 1, true),
  ('premium-room', 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1400&q=80', 'Premium Room corner view and lounge', 2, false),
  ('premium-room', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1400&q=80', 'Premium Room soaking tub suite', 3, false),
  ('executive-suite', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1600&q=85', 'Executive Suite master bedroom', 1, true),
  ('executive-suite', 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1400&q=80', 'Executive Suite living salon', 2, false),
  ('executive-suite', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80', 'Executive Suite dining terrace', 3, false),
  ('presidential-suite', 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1600&q=85', 'Presidential Suite twilight skyline', 1, true),
  ('presidential-suite', 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1400&q=80', 'Presidential Suite master wing', 2, false),
  ('presidential-suite', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80', 'Presidential Suite private terrace', 3, false)
) as v(slug, url, alt, sort_order, is_primary) on r.slug = v.slug;

-- Link Amenities
insert into public.room_amenities (room_id, amenity_id)
select r.id, a.id from public.rooms r, public.amenities a
where r.slug = 'deluxe-king-room' and a.slug in ('king-bed','rain-shower','espresso-atelier','smart-lighting','high-speed-wifi','champagne-bar')
on conflict do nothing;

insert into public.room_amenities (room_id, amenity_id)
select r.id, a.id from public.rooms r, public.amenities a
where r.slug = 'premium-room' and a.slug in ('king-bed','rain-shower','soaking-tub','panoramic-balcony','espresso-atelier','smart-lighting','high-speed-wifi','champagne-bar','spa-access')
on conflict do nothing;

insert into public.room_amenities (room_id, amenity_id)
select r.id, a.id from public.rooms r, public.amenities a
where r.slug = 'executive-suite' and a.slug in ('king-bed','rain-shower','soaking-tub','panoramic-balcony','butler-service','private-lounge','espresso-atelier','smart-lighting','high-speed-wifi','champagne-bar','spa-access')
on conflict do nothing;

insert into public.room_amenities (room_id, amenity_id)
select r.id, a.id from public.rooms r, public.amenities a
where r.slug = 'presidential-suite'
on conflict do nothing;

-- Hotel Extra Services
insert into public.hotel_services (slug, name, description, price, pricing_type, sort_order) values
  ('daily-breakfast', 'Aurelia Champagne Breakfast', 'Daily artisanal breakfast served in our conservatory or privately in-suite.', 65.00, 'per_guest', 1),
  ('airport-pickup', 'Private Chauffeur Transfer', 'One-way Maybach limousine arrival transfer from airport with concierge meet.', 190.00, 'per_stay', 2),
  ('spa-ritual', 'Nocturnal Thermal Spa Ritual', '90-minute private botanical massage and volcanic basalt thermal circuit.', 280.00, 'per_guest', 3),
  ('late-checkout', 'Late Departure Privilege (6 PM)', 'Guaranteed extended sanctuary access until 6:00 PM on departure day.', 160.00, 'per_stay', 4)
on conflict (slug) do nothing;
