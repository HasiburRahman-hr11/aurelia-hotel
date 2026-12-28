import { Suspense } from "react";
import { SEED_SERVICES } from "@/lib/db/seed-data";
import { BookingEngine } from "@/components/booking/booking-engine";
import { Footer } from "@/components/layout/footer";

export default function BookingPage() {
  return (
    <>
      <div className="pt-32 pb-24 bg-[#090909] min-h-screen">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <header className="max-w-2xl space-y-3 mb-12">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A]">
              Direct Reservations
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#F4F0E8]">
              Reserve Your Stay at Aurelia
            </h1>
            <p className="text-sm text-[#A7A29A]">
              Live availability checking, double-booking protection, and transparent
              dynamic pricing stored locally in your browser.
            </p>
          </header>

          <Suspense
            fallback={
              <div className="border border-white/10 bg-[#141414] p-12 text-center text-xs uppercase tracking-[0.2em] text-[#A7A29A]">
                Loading reservation engine...
              </div>
            }
          >
            <BookingEngine
              stripeEnabled={false}
              initialServices={SEED_SERVICES}
            />
          </Suspense>
        </div>
      </div>
      <Footer />
    </>
  );
}
