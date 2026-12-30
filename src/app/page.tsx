import type { Metadata } from 'next';
import { HomeStage } from '@/components/public/home/HomeStage';
import { HomeHero, PlayedBand, FilmBand, HowItWorks, AnalysisBand, AcademyBand, WellnessBand, CommunityBand, GrassrootsBand, CredibilityBand, AvailabilityBand, ClosingBand } from '@/components/public/home/sections';
import { PublicFooter } from '@/components/public/PublicFooter';
import '@/components/public/public.css';

export const metadata: Metadata = {
  title: 'SHIFTUP: From Grassroots to Greatness',
  description: 'Professional cricket technology, built for grassroots cricket. Film one net session, get one clear fix, train it with Academy drills. Free to start.',
};

export default function HomePage() {
  return (
    <HomeStage>
      <HomeHero />
      <PlayedBand />
      <FilmBand />
      <HowItWorks />
      <AnalysisBand />
      <AcademyBand />
      <WellnessBand />
      <CommunityBand />
      <GrassrootsBand />
      <CredibilityBand />
      <AvailabilityBand />
      <ClosingBand />
      <PublicFooter />
    </HomeStage>
  );
}
