import Link from "next/link";
import { ArrowRight, Maximize2, Users } from "lucide-react";
import { formatCurrency } from "@/lib/pricing";
import type { Room } from "@/lib/types";

export function RoomsShowcase({ rooms }: { rooms: Room[] }) {
  return (
    <section
      id="rooms-collection"
      className="bg-[#0d0d0c] py-28 border-t border-white/10"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <div className="space-y-4 max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
              Residences & Suites
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-light text-[#F4F0E8]">
              Private Architectural Sanctuaries
            </h2>
          </div>
          <Link href="/rooms" className="btn-ghost-luxury self-start md:self-auto">
            View All Rooms
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {rooms.map((room) => (
            <article
              key={room.id}
              className="group border border-white/10 bg-[#141414] flex flex-col overflow-hidden transition-colors hover:border-[#C7A66A]/45"
            >
              <Link
                href={`/rooms/${room.slug}`}
                className="relative aspect-[16/10] overflow-hidden bg-[#090909]"
              >
                <img
                  src={room.images[0]?.url}
                  alt={room.name}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/80 via-transparent to-transparent" />
                <span className="absolute bottom-4 left-5 text-[10px] uppercase tracking-[0.22em] text-[#C7A66A]">
                  {room.floor_range}
                </span>
              </Link>

              <div className="p-7 flex flex-col flex-1 justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-4">
                    <Link href={`/rooms/${room.slug}`}>
                      <h3 className="font-serif text-3xl font-light text-[#F4F0E8] group-hover:text-[#C7A66A] transition-colors">
                        {room.name}
                      </h3>
                    </Link>
                    <div className="text-right shrink-0">
                      <span className="text-lg text-[#C7A66A]">
                        {formatCurrency(room.price_per_night)}
                      </span>
                      <span className="block text-[10px] uppercase tracking-[0.18em] text-[#A7A29A]">
                        Per Night
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-[#A7A29A] leading-relaxed">
                    {room.short_description}
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="flex items-center gap-6 text-[11px] uppercase tracking-[0.16em] text-[#A7A29A] border-t border-white/10 pt-4">
                    <span className="inline-flex items-center gap-2">
                      <Maximize2 className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                      {room.size_sqm} m²
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-[#C7A66A]" strokeWidth={1.5} />
                      Up to {room.max_adults} Adults
                    </span>
                  </div>

                  <div className="flex gap-3">
                    <Link
                      href={`/rooms/${room.slug}`}
                      className="btn-ghost-luxury flex-1 px-4 py-3 text-[10px]"
                    >
                      Explore Room
                    </Link>
                    <Link
                      href={`/booking?room=${room.slug}`}
                      className="btn-luxury flex-1 px-4 py-3 text-[10px]"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
