import { SEED_ROOMS } from "@/lib/db/seed-data";
import { CinematicExperience } from "@/components/home/cinematic-experience";
import { FacilitiesSection } from "@/components/home/facilities-section";
import { RoomsShowcase } from "@/components/home/rooms-showcase";
import { AboutSection } from "@/components/home/about-section";
import { Footer } from "@/components/layout/footer";

export default function HomePage() {
  return (
    <>
      <CinematicExperience rooms={SEED_ROOMS} />
      <FacilitiesSection />
      <RoomsShowcase rooms={SEED_ROOMS} />
      <AboutSection />
      <Footer />
    </>
  );
}
