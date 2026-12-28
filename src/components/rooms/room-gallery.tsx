"use client";

import { useState } from "react";
import type { RoomImage } from "@/lib/types";
import { cn } from "@/lib/utils";

export function RoomGallery({ images, roomName }: { images: RoomImage[]; roomName: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = images[activeIndex] ?? images[0];

  if (!current) {
    return (
      <div className="aspect-[16/9] w-full bg-[#141414] border border-white/10 flex items-center justify-center text-sm text-[#A7A29A]">
        No photography available
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative aspect-[16/9] w-full overflow-hidden border border-white/10 bg-[#141414]">
        <img
          src={current.url}
          alt={current.alt || roomName}
          className="h-full w-full object-cover transition-opacity duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090909]/45 via-transparent to-transparent" />
        <span className="absolute bottom-4 right-5 bg-[#090909]/80 border border-white/15 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#F4F0E8]">
          {activeIndex + 1} / {images.length}
        </span>
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "relative aspect-[16/10] overflow-hidden border transition-all",
                idx === activeIndex
                  ? "border-[#C7A66A] opacity-100"
                  : "border-white/10 opacity-60 hover:opacity-100"
              )}
              aria-label={`View image ${idx + 1} of ${roomName}`}
            >
              <img
                src={img.url}
                alt={img.alt || `${roomName} view ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
