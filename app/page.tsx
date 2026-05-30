import { HeroSection } from "@/src/components/landing/hero-section";
import { LandingSections } from "@/src/components/landing/landing-sections";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-black">
      <HeroSection />
      <LandingSections />
    </main>
  );
}
