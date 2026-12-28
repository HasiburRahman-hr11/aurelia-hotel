import Link from "next/link";

export function AboutSection() {
  return (
    <section
      id="about"
      className="bg-[#090909] py-28 border-t border-white/10"
    >
      <div className="mx-auto max-w-5xl px-6 lg:px-10 text-center space-y-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#C7A66A]">
          The Philosophy
        </p>
        <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-light text-[#F4F0E8] leading-[1.12]">
          Architecture shaped by silence, warm light, and quiet precision.
        </h2>
        <p className="text-sm sm:text-base text-[#A7A29A] leading-relaxed max-w-2xl mx-auto">
          Conceived as an intimate vertical sanctuary, Aurelia houses only
          seventeen signature residences across its pinnacle floors. Every stone
          surface, acoustic corridor, and twilight ritual is orchestrated so our
          guests feel suspended far beyond the ordinary.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 border-t border-white/10">
          {[
            { value: "17", label: "Signature Residences" },
            { value: "34", label: "Architectural Floors" },
            { value: "24/7", label: "Private Butler Service" },
          ].map((stat) => (
            <div key={stat.label} className="space-y-2">
              <div className="font-serif text-4xl text-[#C7A66A]">
                {stat.value}
              </div>
              <div className="text-[11px] uppercase tracking-[0.22em] text-[#A7A29A]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-6">
          <Link href="/booking" className="btn-luxury">
            Reserve Your Stay
          </Link>
        </div>
      </div>
    </section>
  );
}
