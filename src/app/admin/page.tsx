"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Building2,
  CalendarCheck,
  Loader2,
  Search,
  Users,
  Wallet,
} from "lucide-react";
import { formatCurrency } from "@/lib/pricing";
import type {
  AdminOverviewStats,
  Booking,
  BookingStatus,
  Room,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "overview" | "bookings" | "rooms" | "guests";

interface GuestSummary {
  email: string;
  full_name: string;
  phone: string;
  country: string;
  bookings_count: number;
  total_spent: number;
  last_stay: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [guests, setGuests] = useState<GuestSummary[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomPrice, setNewRoomPrice] = useState("1200");
  const [newRoomInventory, setNewRoomInventory] = useState("3");
  const [roomMsg, setRoomMsg] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const ovRes = await fetch("/api/admin/overview");
      if (ovRes.status === 401) {
        router.replace("/login");
        return;
      }
      if (ovRes.status === 403) {
        setUnauthorized(true);
        return;
      }
      const [ov, bk, rm, gs] = await Promise.all([
        ovRes.json(),
        fetch("/api/admin/bookings").then((r) => r.json()),
        fetch("/api/admin/rooms").then((r) => r.json()),
        fetch("/api/admin/guests").then((r) => r.json()),
      ]);
      setStats(ov.stats);
      setBookings(bk.bookings || []);
      setRooms(rm.rooms || []);
      setGuests(gs.guests || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStatusChange = async (bookingId: string, status: BookingStatus) => {
    const res = await fetch(`/api/admin/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok && data.booking) {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? data.booking : b))
      );
      loadAll();
    }
  };

  const handleToggleRoom = async (room: Room) => {
    const res = await fetch(`/api/admin/rooms/${room.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !room.is_active }),
    });
    const data = await res.json();
    if (res.ok && data.room) {
      setRooms((prev) => prev.map((r) => (r.id === room.id ? data.room : r)));
    }
  };

  const handleUpdateRoomPrice = async (room: Room, price: number) => {
    if (!Number.isFinite(price) || price <= 0) return;
    const res = await fetch(`/api/admin/rooms/${room.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ price_per_night: price }),
    });
    const data = await res.json();
    if (res.ok && data.room) {
      setRooms((prev) => prev.map((r) => (r.id === room.id ? data.room : r)));
      setRoomMsg(`Updated ${room.name} rate to ${formatCurrency(price)}.`);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    setRoomMsg(null);
    const slug = newRoomName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
    const res = await fetch("/api/admin/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newRoomName.trim(),
        slug,
        category: "executive",
        short_description: "Newly added luxury architectural residence at Aurelia.",
        description:
          "Spacious luxury suite featuring warm limestone finishes, bespoke lighting, panoramic glass walls, and private butler service.",
        price_per_night: Number(newRoomPrice) || 1200,
        max_adults: 2,
        max_children: 1,
        total_inventory: Number(newRoomInventory) || 3,
        size_sqm: 95,
        bed_type: "1 Emperor King Bed",
        view_type: "Panoramic Skyline View",
        floor_range: "Floors 20 – 26",
        highlights: ["Floor-to-ceiling glazing", "Private lounge"],
        is_active: true,
      }),
    });
    const data = await res.json();
    if (res.ok && data.room) {
      setRooms((prev) => [...prev, data.room]);
      setNewRoomName("");
      setRoomMsg(`Created ${data.room.name}.`);
    } else {
      setRoomMsg(data.error || "Failed to create room.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#C7A66A]" />
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center px-6 text-center">
        <div className="border border-white/15 bg-[#141414] p-10 max-w-md space-y-4">
          <h1 className="font-serif text-3xl text-[#F4F0E8]">
            Administrator Access Required
          </h1>
          <p className="text-xs text-[#A7A29A]">
            Your account does not have permission to access the Aurelia management console.
          </p>
        </div>
      </div>
    );
  }

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.reference_code.toLowerCase().includes(q) ||
      b.guest.full_name.toLowerCase().includes(q) ||
      b.guest.email.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#090909] pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-10 space-y-10">
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
              Executive Console
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#F4F0E8]">
              Aurelia Management
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ["overview", "Overview"],
                ["bookings", "Bookings"],
                ["rooms", "Rooms"],
                ["guests", "Guests"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  "px-4 py-2 text-[11px] uppercase tracking-[0.2em] border transition-colors",
                  tab === key
                    ? "border-[#C7A66A] bg-[#C7A66A] text-[#090909] font-semibold"
                    : "border-white/15 text-[#A7A29A] hover:text-[#F4F0E8]"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        {/* OVERVIEW */}
        {tab === "overview" && stats && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  label: "Total Reservations",
                  value: String(stats.totalReservations),
                  icon: CalendarCheck,
                },
                {
                  label: "Gross Revenue",
                  value: formatCurrency(stats.totalRevenue),
                  icon: Wallet,
                },
                {
                  label: "Occupancy (14d)",
                  value: `${stats.occupancyRate}%`,
                  icon: Building2,
                },
                {
                  label: "Upcoming Check-Ins",
                  value: String(stats.upcomingCheckIns),
                  icon: Users,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="border border-white/12 bg-[#141414] p-6 space-y-3"
                >
                  <div className="flex items-center justify-between text-[#C7A66A]">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#A7A29A]">
                      {card.label}
                    </span>
                    <card.icon className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <div className="font-serif text-3xl text-[#F4F0E8]">
                    {card.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="border border-white/12 bg-[#141414] p-6 space-y-4">
              <h2 className="font-serif text-2xl font-light text-[#F4F0E8]">
                Recent Reservations
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[10px] uppercase tracking-[0.2em] text-[#A7A29A]">
                    <tr>
                      <th className="py-3 pr-4">Reference</th>
                      <th className="py-3 pr-4">Guest</th>
                      <th className="py-3 pr-4">Room</th>
                      <th className="py-3 pr-4">Dates</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {stats.recentBookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3 pr-4 text-[#C7A66A]">{b.reference_code}</td>
                        <td className="py-3 pr-4 text-[#F4F0E8]">{b.guest.full_name}</td>
                        <td className="py-3 pr-4 text-[#A7A29A]">{b.room_name}</td>
                        <td className="py-3 pr-4 text-[#A7A29A]">
                          {b.check_in} → {b.check_out}
                        </td>
                        <td className="py-3 pr-4 uppercase tracking-[0.14em] text-[10px]">
                          {b.status.replace(/_/g, " ")}
                        </td>
                        <td className="py-3 text-right text-[#F4F0E8]">
                          {formatCurrency(b.total_amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* BOOKINGS */}
        {tab === "bookings" && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-4">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="h-4 w-4 text-[#A7A29A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search reference, guest, or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input-luxury pl-10 text-xs"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input-luxury w-auto min-w-[180px] text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending_payment">Pending Payment</option>
                <option value="checked_in">Checked In</option>
                <option value="checked_out">Checked Out</option>
                <option value="cancellation_requested">Cancellation Requested</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="border border-white/12 bg-[#141414] overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead className="border-b border-white/10 text-[10px] uppercase tracking-[0.2em] text-[#A7A29A]">
                  <tr>
                    <th className="p-4">Reference</th>
                    <th className="p-4">Guest</th>
                    <th className="p-4">Residence</th>
                    <th className="p-4">Stay</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {filteredBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="p-4 text-[#C7A66A]">{b.reference_code}</td>
                      <td className="p-4">
                        <div className="text-[#F4F0E8]">{b.guest.full_name}</div>
                        <div className="text-[#A7A29A] text-[11px]">{b.guest.email}</div>
                      </td>
                      <td className="p-4 text-[#F4F0E8]">{b.room_name}</td>
                      <td className="p-4 text-[#A7A29A]">
                        {b.check_in} → {b.check_out}
                      </td>
                      <td className="p-4 uppercase text-[10px] tracking-[0.14em] text-[#A7A29A]">
                        {b.payment_status}
                      </td>
                      <td className="p-4">
                        <select
                          value={b.status}
                          onChange={(e) =>
                            handleStatusChange(b.id, e.target.value as BookingStatus)
                          }
                          className="bg-[#090909] border border-white/15 px-2.5 py-1 text-[11px] text-[#F4F0E8]"
                        >
                          <option value="pending_payment">pending_payment</option>
                          <option value="confirmed">confirmed</option>
                          <option value="checked_in">checked_in</option>
                          <option value="checked_out">checked_out</option>
                          <option value="cancellation_requested">cancellation_requested</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                      <td className="p-4 text-right text-[#F4F0E8]">
                        {formatCurrency(b.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ROOMS */}
        {tab === "rooms" && (
          <div className="space-y-8">
            <form
              onSubmit={handleCreateRoom}
              className="border border-white/12 bg-[#141414] p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
            >
              <div className="sm:col-span-2">
                <label className="label-luxury">New Residence Name</label>
                <input
                  type="text"
                  placeholder="Penthouse Horizon Loft"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  className="input-luxury text-xs"
                />
              </div>
              <div>
                <label className="label-luxury">Nightly Rate (USD)</label>
                <input
                  type="number"
                  value={newRoomPrice}
                  onChange={(e) => setNewRoomPrice(e.target.value)}
                  className="input-luxury text-xs"
                />
              </div>
              <div>
                <button type="submit" className="btn-luxury w-full py-3">
                  Add Room
                </button>
              </div>
              {roomMsg && (
                <p className="sm:col-span-4 text-xs text-[#C7A66A]">{roomMsg}</p>
              )}
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="border border-white/12 bg-[#141414] p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#C7A66A]">
                        {room.category}
                      </span>
                      <h3 className="font-serif text-2xl text-[#F4F0E8]">
                        {room.name}
                      </h3>
                      <p className="text-xs text-[#A7A29A]">
                        Inventory: {room.total_inventory} · {room.size_sqm} m²
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleRoom(room)}
                      className={cn(
                        "px-3 py-1 text-[10px] uppercase tracking-[0.18em] border",
                        room.is_active
                          ? "border-[#6f9c7a] text-[#6f9c7a]"
                          : "border-white/20 text-[#A7A29A]"
                      )}
                    >
                      {room.is_active ? "Active" : "Inactive"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                    <span className="text-[#A7A29A]">
                      Current Rate:{" "}
                      <strong className="text-[#F4F0E8]">
                        {formatCurrency(room.price_per_night)}
                      </strong>
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateRoomPrice(room, room.price_per_night + 50)
                        }
                        className="border border-white/20 px-2.5 py-1 hover:border-[#C7A66A]"
                      >
                        +$50
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateRoomPrice(
                            room,
                            Math.max(100, room.price_per_night - 50)
                          )
                        }
                        className="border border-white/20 px-2.5 py-1 hover:border-[#C7A66A]"
                      >
                        -$50
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GUESTS */}
        {tab === "guests" && (
          <div className="border border-white/12 bg-[#141414] overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="border-b border-white/10 text-[10px] uppercase tracking-[0.2em] text-[#A7A29A]">
                <tr>
                  <th className="p-4">Guest</th>
                  <th className="p-4">Contact</th>
                  <th className="p-4">Country</th>
                  <th className="p-4">Bookings</th>
                  <th className="p-4">Last Stay</th>
                  <th className="p-4 text-right">Total Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {guests.map((g) => (
                  <tr key={g.email}>
                    <td className="p-4 text-[#F4F0E8]">{g.full_name}</td>
                    <td className="p-4 text-[#A7A29A]">
                      {g.email}
                      <br />
                      {g.phone}
                    </td>
                    <td className="p-4 text-[#A7A29A]">{g.country}</td>
                    <td className="p-4 text-[#F4F0E8]">{g.bookings_count}</td>
                    <td className="p-4 text-[#A7A29A]">{g.last_stay}</td>
                    <td className="p-4 text-right text-[#C7A66A]">
                      {formatCurrency(g.total_spent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
