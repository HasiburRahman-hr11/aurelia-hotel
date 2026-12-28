"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { CINEMATIC_SCENES, LOBBY_HOTSPOTS } from "@/lib/constants";
import { formatCurrency } from "@/lib/pricing";
import type { Room } from "@/lib/types";
import { cn } from "@/lib/utils";

const ExperienceCanvas = dynamic(
  () =>
    import("@/components/three/experience-canvas").then(
      (mod) => mod.ExperienceCanvas
    ),
  { ssr: false }
);

const ROOM_ACCENTS: Record<string, string> = {
  deluxe: "#C7A66A",
  premium: "#b6a38d",
  executive: "#d4b47c",
  presidential: "#e2c897",
};

interface CinematicExperienceProps {
  rooms: Room[];
}

export function CinematicExperience({ rooms }: CinematicExperienceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.45, // Smooth cinematic one-shot camera scrub synced to scroll progress
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          setProgress(self.progress);
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const totalScenes = CINEMATIC_SCENES.length;
  const clampedProgress = Math.max(0, Math.min(0.9999, progress));
  const activeIndex = Math.min(
    totalScenes - 1,
    Math.floor(clampedProgress * totalScenes)
  );
  const activeScene = CINEMATIC_SCENES[activeIndex];

  const isLobby = activeScene.id === "lobby";
  const isRoomsShowcase = activeScene.id === "rooms-showcase";
  const activeRoom = rooms[activeRoomIndex] ?? rooms[0];
  const roomAccent = activeRoom
    ? ROOM_ACCENTS[activeRoom.category] || "#C7A66A"
    : "#C7A66A";

  const jumpToScene = (index: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const docTop = rect.top + window.scrollY;
    const scrollable = containerRef.current.offsetHeight - window.innerHeight;
    const target = (index + 0.35) / totalScenes;
    window.scrollTo({
      top: docTop + scrollable * target,
      behavior: "smooth",
    });
  };

  return (
    <section
      id="experience"
      ref={containerRef}
      className="relative h-[640vh] bg-[#070707]"
      aria-label="Aurelia Cinematic 3D Experience"
    >
      {/* Sticky Fullscreen 3D Viewport */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div className="absolute inset-0">
          <ExperienceCanvas
            scrollProgressRef={scrollProgressRef}
            roomAccent={roomAccent}
          />
        </div>

        {/* Light Atmospheric Vignettes */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090909]/45 via-transparent to-[#090909]/72" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090909]/48 via-transparent to-[#090909]/22" />

        {/* Scene Checkpoint Progress Rail */}
        <div
          className="hidden md:flex fixed right-7 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-3"
          style={{
            opacity: progress < 0.99 ? 1 : 0,
            pointerEvents: progress < 0.99 ? "auto" : "none",
          }}
        >
          {CINEMATIC_SCENES.map((scene, idx) => {
            const active = activeIndex === idx;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => jumpToScene(idx)}
                className="group flex items-center gap-3 py-0.5 text-right"
                aria-label={`Jump to scene ${scene.label}`}
              >
                <span
                  className={cn(
                    "text-[10px] uppercase tracking-[0.22em] transition-all duration-300",
                    active
                      ? "text-[#C7A66A] opacity-100"
                      : "text-[#A7A29A] opacity-0 group-hover:opacity-100"
                  )}
                >
                  {scene.label}
                </span>
                <span
                  className={cn(
                    "h-[1px] transition-all duration-300",
                    active ? "w-8 bg-[#C7A66A]" : "w-3 bg-white/30 group-hover:w-5"
                  )}
                />
              </button>
            );
          })}
        </div>

        {/* Interactive Lobby Hotspots (Scene 02) */}
        <AnimatePresence>
          {isLobby && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="hidden md:block absolute inset-0 z-20 pointer-events-none"
            >
              {LOBBY_HOTSPOTS.map((spot) => {
                const isOpen = activeHotspot === spot.id;
                return (
                  <div
                    key={spot.id}
                    className="absolute pointer-events-auto"
                    style={{ left: spot.x, top: spot.y }}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveHotspot(isOpen ? null : spot.id)}
                      className="flex items-center gap-2 border border-[#C7A66A]/65 bg-[#090909]/80 backdrop-blur-sm px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#F4F0E8] hover:border-[#C7A66A] transition-colors"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C7A66A] animate-pulse" />
                      {spot.label}
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 6 }}
                          className="mt-2 w-64 border border-white/15 bg-[#0f0f0e]/95 backdrop-blur-md p-4 text-xs leading-relaxed text-[#A7A29A]"
                        >
                          {spot.detail}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Editorial Overlay — Locked 1:1 with piecewise 3D camera checkpoint */}
        <div className="relative z-20 mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-14 lg:px-10 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-8">
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeScene.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
                    <span>{activeScene.index}</span>
                    <span className="h-[1px] w-8 bg-[#C7A66A]/60" />
                    <span>{activeScene.eyebrow}</span>
                  </div>

                  {activeScene.id === "hero" ? (
                    <h1 className="font-serif text-6xl sm:text-7xl lg:text-8xl font-light tracking-[0.14em] text-[#F4F0E8] leading-[0.95]">
                      AURELIA
                      <span className="block mt-3 text-lg sm:text-xl lg:text-2xl tracking-[0.34em] text-[#C7A66A] font-sans font-light">
                        BEYOND THE ORDINARY.
                      </span>
                    </h1>
                  ) : (
                    <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-light tracking-[0.06em] text-[#F4F0E8] leading-[1.05]">
                      {activeScene.title}
                    </h2>
                  )}

                  <p className="max-w-xl text-sm sm:text-base text-[#E2DCD0] leading-relaxed font-light">
                    {activeScene.subtitle}
                  </p>

                  {activeScene.highlights && (
                    <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-[11px] uppercase tracking-[0.2em] text-[#C9C3B8]">
                      {activeScene.highlights.map((h) => (
                        <span key={h} className="inline-flex items-center gap-2">
                          <Sparkles className="h-3 w-3 text-[#C7A66A]" strokeWidth={1.5} />
                          {h}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-3">
                    {activeScene.ctaHref && activeScene.ctaLabel && (
                      <Link href={activeScene.ctaHref} className="btn-luxury">
                        {activeScene.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </Link>
                    )}
                    {activeScene.id === "hero" && (
                      <button
                        type="button"
                        onClick={() => jumpToScene(1)}
                        className="btn-ghost-luxury"
                      >
                        Begin Flight
                      </button>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="lg:col-span-5 flex lg:justify-end">
              {isRoomsShowcase && activeRoom ? (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full max-w-md border border-white/15 bg-[#0e0d0c]/88 backdrop-blur-md p-6 space-y-5"
                >
                  <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                    {rooms.slice(0, 4).map((room, idx) => (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setActiveRoomIndex(idx)}
                        className={cn(
                          "text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 border transition-colors",
                          idx === activeRoomIndex
                            ? "border-[#C7A66A] text-[#C7A66A] bg-[#C7A66A]/10"
                            : "border-transparent text-[#A7A29A] hover:text-[#F4F0E8]"
                        )}
                      >
                        {room.category}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-serif text-2xl text-[#F4F0E8]">
                        {activeRoom.name}
                      </h3>
                      <span className="text-sm text-[#C7A66A] tracking-wider">
                        {formatCurrency(activeRoom.price_per_night)}
                        <span className="text-[#A7A29A] text-xs"> / night</span>
                      </span>
                    </div>
                    <p className="text-xs text-[#A7A29A] leading-relaxed">
                      {activeRoom.short_description}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3 border-y border-white/10 py-3 text-[11px]">
                    <div>
                      <span className="block text-[#A7A29A] uppercase tracking-[0.14em] text-[9px]">
                        Size
                      </span>
                      <span className="text-[#F4F0E8]">{activeRoom.size_sqm} m²</span>
                    </div>
                    <div>
                      <span className="block text-[#A7A29A] uppercase tracking-[0.14em] text-[9px]">
                        Guests
                      </span>
                      <span className="text-[#F4F0E8]">
                        Up to {activeRoom.max_adults}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#A7A29A] uppercase tracking-[0.14em] text-[9px]">
                        View
                      </span>
                      <span className="text-[#F4F0E8] truncate block">
                        {activeRoom.view_type.split(" ")[0]}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Link
                      href={`/rooms/${activeRoom.slug}`}
                      className="btn-ghost-luxury flex-1 px-4 py-3 text-[10px]"
                    >
                      Explore Room
                    </Link>
                    <Link
                      href={`/booking?room=${activeRoom.slug}`}
                      className="btn-luxury flex-1 px-4 py-3 text-[10px]"
                    >
                      Book This Room
                    </Link>
                  </div>
                </motion.div>
              ) : (
                <div className="hidden lg:flex flex-col items-end gap-3 text-[10px] uppercase tracking-[0.26em] text-[#C9C3B8]">
                  <div className="flex items-center gap-3">
                    <span>
                      {activeScene.index} / 0{totalScenes}
                    </span>
                    <div className="w-24 h-[1px] bg-white/15 relative overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-[#C7A66A]"
                        style={{ width: `${Math.round(progress * 100)}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      jumpToScene(Math.min(totalScenes - 1, activeIndex + 1))
                    }
                    className="inline-flex items-center gap-2 text-[#F4F0E8]/80 hover:text-[#C7A66A] transition-colors"
                  >
                    <span>Next: {CINEMATIC_SCENES[Math.min(totalScenes - 1, activeIndex + 1)].label}</span>
                    <ArrowDown className="h-3.5 w-3.5 animate-bounce" strokeWidth={1.5} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
