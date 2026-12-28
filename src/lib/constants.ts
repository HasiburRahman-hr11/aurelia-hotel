export interface SceneMeta {
  id: string;
  index: string;
  label: string;
  range: [number, number];
  eyebrow: string;
  title: string;
  subtitle: string;
  highlights?: string[];
  ctaLabel?: string;
  ctaHref?: string;
}

export const CINEMATIC_SCENES: SceneMeta[] = [
  {
    id: "hero",
    index: "01",
    label: "Arrival",
    range: [0.0, 0.125],
    eyebrow: "Five-Star Sanctuary",
    title: "AURELIA",
    subtitle: "Discover a new dimension of luxury.",
    ctaLabel: "Reserve Your Stay",
    ctaHref: "/booking",
  },
  {
    id: "lobby",
    index: "02",
    label: "The Grand Lobby",
    range: [0.125, 0.25],
    eyebrow: "Entrance & Atrium",
    title: "WELCOME TO AURELIA",
    subtitle: "Where exceptional architecture meets extraordinary hospitality.",
    highlights: ["Travertine Colonnades", "Suspended Brass Chandelier", "24-Hour Private Concierge"],
    ctaLabel: "Explore Residences",
    ctaHref: "/rooms",
  },
  {
    id: "dining",
    index: "03",
    label: "Fine Dining",
    range: [0.25, 0.375],
    eyebrow: "Atelier Nocturne",
    title: "FINE DINING",
    subtitle: "Seasonal tasting menus sculpted by flame, smoke, and rare vintage pairings under soft candlelight.",
    highlights: ["Two-Michelin-Star Chef", "Private Cellar Vault", "Skyline Conservatory"],
    ctaLabel: "Explore More",
    ctaHref: "/#facilities",
  },
  {
    id: "pool",
    index: "04",
    label: "Infinity Pool",
    range: [0.375, 0.5],
    eyebrow: "Sky Terrace",
    title: "INFINITY SWIMMING POOL",
    subtitle: "A heated obsidian-edge horizon floating thirty-two floors above the city lights.",
    highlights: ["Heated Mineral Water", "Private Cabanas", "Twilight Champagne Service"],
    ctaLabel: "Explore More",
    ctaHref: "/#facilities",
  },
  {
    id: "spa",
    index: "05",
    label: "Spa & Wellness",
    range: [0.5, 0.625],
    eyebrow: "Thermal Sanctuary",
    title: "SPA & WELLNESS",
    subtitle: "Restorative basalt pools, aromatic steam chambers, and bespoke nocturnal rituals designed for quiet renewal.",
    highlights: ["Thermal Stone Pools", "Botanical Suites", "Sound Bath Chambers"],
    ctaLabel: "Explore More",
    ctaHref: "/#facilities",
  },
  {
    id: "fitness",
    index: "06",
    label: "Fitness Center",
    range: [0.625, 0.75],
    eyebrow: "Movement Atelier",
    title: "FITNESS CENTER",
    subtitle: "Architectural performance spaces equipped with bespoke Italian machinery and panoramic horizon views.",
    highlights: ["Private Training Studio", "Pilates & Mobility Suite", "Recovery Cold Plunge"],
    ctaLabel: "Explore More",
    ctaHref: "/#facilities",
  },
  {
    id: "events",
    index: "07",
    label: "Conference & Events",
    range: [0.75, 0.875],
    eyebrow: "The Grand Salon",
    title: "CONFERENCE & EVENTS",
    subtitle: "Intimate executive salons and a double-height ballroom engineered for private summits and galas.",
    highlights: ["Up to 240 Guests", "Acoustic Timber Paneling", "Dedicated Event Director"],
    ctaLabel: "Inquire & Reserve",
    ctaHref: "/booking",
  },
  {
    id: "rooms-showcase",
    index: "08",
    label: "The Suites",
    range: [0.875, 1.0],
    eyebrow: "Private Sanctuaries",
    title: "SIGNATURE RESIDENCES",
    subtitle: "Step beyond the corridor into warm limestone suites tailored for unhurried nights above the skyline.",
    ctaLabel: "Explore All Rooms",
    ctaHref: "/rooms",
  },
];

export const FACILITIES = [
  {
    id: "dining",
    eyebrow: "Atelier Nocturne",
    title: "Fine Dining Restaurant",
    description:
      "Helmed by Chef Henri Laurent, our flagship dining room pairs open-hearth technique with coastal harvests and a 1,400-label cellar.",
    hours: "Dinner 18:00 – 23:30 · Tasting Menu Available",
    highlights: ["9-Course Seasonal Tasting", "Private Sommelier Vault", "Candlelit Conservatory"],
    image:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "pool",
    eyebrow: "Level 32 Terrace",
    title: "Infinity Swimming Pool",
    description:
      "Suspended along the southern facade, the black-basalt infinity pool reflects the night sky with heated mineral waters year-round.",
    hours: "Daily 06:30 – 23:00 · Adults-Only Twilight Hours",
    highlights: ["38-Meter Heated Horizon", "Sunken Firelight Cabanas", "Evening Aperitif Service"],
    image:
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "spa",
    eyebrow: "Thermal Sanctuary",
    title: "Spa & Wellness",
    description:
      "Carved into quiet subterranean limestone, Aurelia Spa unites hydrotherapy circuits, cedar saunas, and bespoke botanical rituals.",
    hours: "Daily 08:00 – 22:00 · Private Couples Suites",
    highlights: ["Basalt Hydrotherapy Pools", "Himalayan Salt Steam Room", "Bespoke Night Rituals"],
    image:
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "fitness",
    eyebrow: "Movement Atelier",
    title: "Fitness Center",
    description:
      "Sunlit by day and softly amber-lit after dusk, our studio combines artisan strength equipment with holistic recovery spaces.",
    hours: "24 Hours · Personal Trainers on Request",
    highlights: ["Technogym Artis Collection", "Infrared Recovery Sauna", "Private Yoga Pavilion"],
    image:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "events",
    eyebrow: "The Grand Salon",
    title: "Conference & Events",
    description:
      "Flexible architectural salons framed in smoked walnut and brass acoustics host diplomatic forums, launches, and evening galas.",
    hours: "Private Reservations · Full Production Support",
    highlights: ["Ballroom for 240 Guests", "Executive Boardrooms", "Bespoke Culinary Curation"],
    image:
      "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=85",
  },
];

export const LOBBY_HOTSPOTS = [
  {
    id: "chandelier",
    label: "Celestial Chandelier",
    detail: "180 hand-blown smoked glass pendants suspended on spun champagne brass.",
    x: "50%",
    y: "28%",
  },
  {
    id: "reception",
    label: "Private Check-In Desk",
    detail: "Monolithic Nero Marquina marble reception with discreet seated arrival service.",
    x: "68%",
    y: "58%",
  },
  {
    id: "lounge",
    label: "Atrium Library Salon",
    detail: "Curated architectural monographs, rare spirits, and acoustic twilight piano.",
    x: "16%",
    y: "42%",
  },
];
