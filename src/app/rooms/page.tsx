"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BedDouble, Eye, Maximize2, Users } from "lucide-react";
import { clientListRooms } from "@/lib/client-store";
import { SEED_ROOMS } from "@/lib/db/seed-data";
import { formatCurrency } from "@/lib/pricing";
import type { Room } from "@/lib/types";
import { Footer } from "@/components/layout/footer";

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>(SEED_ROOMS);

  useEffect(() => {
    setRooms(clientListRooms());
  }, []);

  return (
    <>
      <div className="pt-32 pb-24 bg-[#090909]">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <header className="max-w-2xl space-y-4 mb-16">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
              Collection
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl font-light text-[#F4F0E8]">
              Rooms & Suites
            </h1>
            <p className="text-sm sm:text-base text-[#A7A29A] leading-relaxed">
              Four distinct residential categories, each sculpted in travertine,
              smoked oak, and champagne brass with acoustic floor-to-ceiling glazing.
            </p>
          </header>

          <div className="space-y-14">
            {rooms.map((room) => (
              <article
                key={room.id}
                className="grid grid-cols-1 lg:grid-cols-12 border border-white/12 bg-[#141414] overflow-hidden"
              >
                <div className="lg:col-span-6 relative aspect-[16/10] lg:aspect-auto bg-[#090909] overflow-hidden">
                  <img
                    src={room.images[0]?.url}
                    alt={room.name}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-5 left-5 bg-[#090909]/80 border border-white/15 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-[#C7A66A]">
                    {room.floor_range}
                  </span>
                </div>

                <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-between gap-8">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <div>
                        <span className="block text-[10px] uppercase tracking-[0.22em] text-[#C7A66A] mb-1">
                          {room.category}
                        </span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#F4F0E8]">
                          {room.name}
                        </h2>
                      </div>
                      <div className="text-right">
                        <span className="font-serif text-3xl text-[#C7A66A]">
                          {formatCurrency(room.price_per_night)}
                        </span>
                        <span className="block text-[10px] uppercase tracking-[0.18em] text-[#A7A29A]">
                          Per Night
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-[#A7A29A] leading-relaxed">
                      {room.description}
                    </p>

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10 text-xs text-[#F4F0E8]/90">
                      <span className="inline-flex items-center gap-2">
                        <Maximize2 className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                        {room.size_sqm} m² Interior
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                        Up to {room.max_adults} Adults, {room.max_children}{" "}
                        {room.max_children === 1 ? "Child" : "Children"}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <BedDouble className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                        {room.bed_type}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <Eye className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                        {room.view_type}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Link
                      href={`/rooms/${room.slug}`}
                      className="btn-ghost-luxury flex-1 min-w-[160px]"
                    >
                      Explore Room
                    </Link>
                    <Link
                      href={`/booking?room=${room.slug}`}
                      className="btn-luxury flex-1 min-w-[160px]"
                    >
                      Book This Room
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
