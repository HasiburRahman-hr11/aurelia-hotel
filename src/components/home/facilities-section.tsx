"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FACILITIES } from "@/lib/constants";

export function FacilitiesSection() {
  return (
    <section
      id="facilities"
      className="relative bg-[#090909] py-28 border-t border-white/10"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="max-w-2xl mb-16 space-y-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
            Curated Experiences
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl font-light text-[#F4F0E8] tracking-[0.04em]">
            Spaces Crafted for Stillness & Ceremony
          </h2>
          <p className="text-sm sm:text-base text-[#A7A29A] leading-relaxed">
            Every wing of Aurelia unfolds as a distinct sensory destination — from
            hearth-driven gastronomy to heated thermal horizons suspended above the city.
          </p>
        </div>

        <div className="space-y-24">
          {FACILITIES.map((item, idx) => {
            const reversed = idx % 2 === 1;
            return (
              <motion.article
                key={item.id}
                id={item.id === "dining" ? "dining-section" : undefined}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center"
              >
                <div
                  className={
                    reversed ? "lg:col-span-7 lg:order-2" : "lg:col-span-7"
                  }
                >
                  <div className="relative aspect-[16/10] overflow-hidden border border-white/10 bg-[#141414]">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090909]/60 via-transparent to-transparent" />
                    <span className="absolute top-5 left-5 bg-[#090909]/80 backdrop-blur-sm border border-white/15 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-[#C7A66A]">
                      0{idx + 1} · {item.eyebrow}
                    </span>
                  </div>
                </div>

                <div
                  className={
                    reversed
                      ? "lg:col-span-5 lg:order-1 space-y-5"
                      : "lg:col-span-5 space-y-5"
                  }
                >
                  <p className="text-[11px] uppercase tracking-[0.24em] text-[#C7A66A]">
                    {item.eyebrow}
                  </p>
                  <h3 className="font-serif text-3xl sm:text-4xl font-light text-[#F4F0E8]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#A7A29A] leading-relaxed">
                    {item.description}
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#F4F0E8]/75 border-l border-[#C7A66A] pl-4">
                    {item.hours}
                  </p>
                  <ul className="space-y-2 pt-2 text-xs text-[#A7A29A]">
                    {item.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-3">
                        <span className="h-[1px] w-4 bg-[#C7A66A]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-3">
                    <Link
                      href="/booking"
                      className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#C7A66A] hover:text-[#F4F0E8] transition-colors"
                    >
                      <span>Reserve Experience</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
