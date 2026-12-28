import Link from "next/link";

export function Footer() {
  return (
    <footer className="no-print border-t border-white/12 bg-[#090909] text-[#A7A29A]">
      <div className="mx-auto max-w-7xl px-6 lg:px-10 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          <div className="md:col-span-5 space-y-4">
            <Link
              href="/"
              className="font-serif text-3xl tracking-[0.28em] text-[#F4F0E8]"
            >
              AURELIA
            </Link>
            <p className="text-sm leading-relaxed max-w-sm">
              Beyond the Ordinary. An architectural five-star sanctuary uniting
              nocturnal calm, fine gastronomy, and intuitive private hospitality.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C7A66A]">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#experience" className="hover:text-[#F4F0E8] transition-colors">
                  The Journey
                </Link>
              </li>
              <li>
                <Link href="/rooms" className="hover:text-[#F4F0E8] transition-colors">
                  Residences
                </Link>
              </li>
              <li>
                <Link href="/#facilities" className="hover:text-[#F4F0E8] transition-colors">
                  Facilities
                </Link>
              </li>
              <li>
                <Link href="/booking" className="hover:text-[#F4F0E8] transition-colors">
                  Reserve Stay
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C7A66A]">
              Guests
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/account" className="hover:text-[#F4F0E8] transition-colors">
                  My Reservations
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#F4F0E8] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-[#F4F0E8] transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#F4F0E8] transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C7A66A]">
              Concierge
            </h3>
            <p className="text-sm leading-relaxed">
              140 Quai de la Lumière, Geneva
              <br />
              concierge@aurelia.hotel
              <br />
              +41 44 555 0100
            </p>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] uppercase tracking-[0.2em]">
          <span>© {new Date().getFullYear()} AURELIA Hospitality</span>
          <span>Privacy · Terms · Accessibility</span>
        </div>
      </div>
    </footer>
  );
}
