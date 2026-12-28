"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, BedDouble, Check, Eye, Maximize2, Users } from "lucide-react";
import { clientGetRoomBySlugOrId, clientListRooms } from "@/lib/client-store";
import { formatCurrency } from "@/lib/pricing";
import type { Room } from "@/lib/types";
import { RoomGallery } from "@/components/rooms/room-gallery";
import { Footer } from "@/components/layout/footer";

export default function RoomDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [room, setRoom] = useState<Room | null>(null);
  const [otherRooms, setOtherRooms] = useState<Room[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!slug) return;
    const found = clientGetRoomBySlugOrId(slug);
    setRoom(found);
    if (found) {
      setOtherRooms(clientListRooms().filter((r) => r.id !== found.id).slice(0, 2));
    }
    setLoaded(true);
  }, [slug]);

  if (!loaded) {
    return <div className="min-h-screen bg-[#090909] pt-32" />;
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center px-6 text-center">
        <div className="space-y-4">
          <h1 className="font-serif text-4xl text-[#F4F0E8]">Residence Not Found</h1>
          <Link href="/rooms" className="btn-luxury">
            Back to Rooms & Suites
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="pt-28 pb-24 bg-[#090909]">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <Link
            href="/rooms"
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#A7A29A] hover:text-[#C7A66A] transition-colors mb-8"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            Back to Rooms & Suites
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-8 space-y-10">
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.26em] text-[#C7A66A]">
                  {room.category} · {room.floor_range}
                </p>
                <h1 className="font-serif text-5xl sm:text-6xl font-light text-[#F4F0E8]">
                  {room.name}
                </h1>
              </div>

              <RoomGallery images={room.images} roomName={room.name} />

              <div className="space-y-4">
                <h2 className="font-serif text-2xl text-[#F4F0E8]">
                  Residence Overview
                </h2>
                <p className="text-sm sm:text-base text-[#A7A29A] leading-relaxed">
                  {room.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 border-t border-white/10 pt-8">
                <div className="space-y-4">
                  <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C7A66A]">
                    Signature Highlights
                  </h3>
                  <ul className="space-y-3 text-sm text-[#D7D1C6]">
                    {room.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <Check
                          className="h-4 w-4 text-[#C7A66A] shrink-0 mt-0.5"
                          strokeWidth={1.5}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C7A66A]">
                    Included Amenities
                  </h3>
                  <ul className="grid grid-cols-1 gap-2.5 text-sm text-[#A7A29A]">
                    {room.amenities.map((am) => (
                      <li key={am.id} className="flex items-center gap-3">
                        <span className="h-[1px] w-3 bg-[#C7A66A]" />
                        <span>{am.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="lg:sticky lg:top-28 border border-white/15 bg-[#141414] p-7 space-y-6">
                <div className="border-b border-white/10 pb-5">
                  <span className="block text-[10px] uppercase tracking-[0.22em] text-[#A7A29A] mb-1">
                    Nightly Rate From
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-serif text-4xl text-[#C7A66A]">
                      {formatCurrency(room.price_per_night)}
                    </span>
                    <span className="text-xs text-[#A7A29A]">USD / night</span>
                  </div>
                </div>

                <dl className="space-y-3 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-white/8">
                    <dt className="inline-flex items-center gap-2 text-[#A7A29A]">
                      <Maximize2 className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                      Interior Area
                    </dt>
                    <dd className="text-[#F4F0E8]">{room.size_sqm} m²</dd>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/8">
                    <dt className="inline-flex items-center gap-2 text-[#A7A29A]">
                      <Users className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                      Occupancy
                    </dt>
                    <dd className="text-[#F4F0E8]">
                      {room.max_adults} Adults · {room.max_children}{" "}
                      {room.max_children === 1 ? "Child" : "Children"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/8">
                    <dt className="inline-flex items-center gap-2 text-[#A7A29A]">
                      <BedDouble className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                      Bed Configuration
                    </dt>
                    <dd className="text-[#F4F0E8] text-right">{room.bed_type}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/8">
                    <dt className="inline-flex items-center gap-2 text-[#A7A29A]">
                      <Eye className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                      Aspect
                    </dt>
                    <dd className="text-[#F4F0E8]">{room.view_type}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[#A7A29A]">Total Suites</dt>
                    <dd className="text-[#C7A66A]">{room.total_inventory} in residence</dd>
                  </div>
                </dl>

                <Link
                  href={`/booking?room=${room.slug}`}
                  className="btn-luxury w-full"
                >
                  Check Availability & Book
                </Link>

                <p className="text-[11px] text-[#A7A29A] text-center leading-relaxed">
                  Instant browser-stored availability · Pay at Hotel ·
                  Complimentary concierge assistance
                </p>
              </div>
            </aside>
          </div>

          {otherRooms.length > 0 && (
            <section className="mt-24 pt-16 border-t border-white/10">
              <h2 className="font-serif text-3xl text-[#F4F0E8] mb-8">
                Also Explore
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {otherRooms.map((other) => (
                  <Link
                    key={other.id}
                    href={`/rooms/${other.slug}`}
                    className="group border border-white/10 bg-[#141414] overflow-hidden flex flex-col sm:flex-row"
                  >
                    <div className="sm:w-44 aspect-[16/10] sm:aspect-auto shrink-0 overflow-hidden bg-[#090909]">
                      <img
                        src={other.images[0]?.url}
                        alt={other.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6 flex flex-col justify-center gap-2">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#C7A66A]">
                        From {formatCurrency(other.price_per_night)} / night
                      </span>
                      <h3 className="font-serif text-2xl text-[#F4F0E8] group-hover:text-[#C7A66A] transition-colors">
                        {other.name}
                      </h3>
                      <p className="text-xs text-[#A7A29A]">{other.view_type}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}
