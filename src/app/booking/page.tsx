import { Suspense } from "react";
import { listHotelServices } from "@/lib/db/repository";
import { isStripeConfigured } from "@/lib/env";
import { BookingEngine } from "@/components/booking/booking-engine";
import { Footer } from "@/components/layout/footer";

export const dynamic = "force-dynamic";

export default async function BookingPage() {
  const services = await listHotelServices();
  const stripeEnabled = isStripeConfigured();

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
              Live database availability, atomic booking protection, and transparent
              server-verified pricing.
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
              stripeEnabled={stripeEnabled}
              initialServices={services}
            />
          </Suspense>
        </div>
      </div>
      <Footer />
    </>
  );
}
