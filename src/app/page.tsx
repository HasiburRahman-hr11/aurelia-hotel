import { listRooms } from "@/lib/db/repository";
import { CinematicExperience } from "@/components/home/cinematic-experience";
import { FacilitiesSection } from "@/components/home/facilities-section";
import { RoomsShowcase } from "@/components/home/rooms-showcase";
import { AboutSection } from "@/components/home/about-section";
import { Footer } from "@/components/layout/footer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rooms = await listRooms();

  return (
    <>
      <CinematicExperience rooms={rooms} />
      <FacilitiesSection />
      <RoomsShowcase rooms={rooms} />
      <AboutSection />
      <Footer />
    </>
  );
}
