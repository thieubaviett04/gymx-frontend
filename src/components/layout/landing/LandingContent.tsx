'use client';

import React from 'react';
import HeroSection from './HeroSection';
import GoalsSection from './GoalsSection';
import StatsSection from './StatsSection';
import PricingSection from './PricingSection';
import TrainersSection from './TrainersSection';
import AmenitiesSection from './AmenitiesSection';
import CtaSection from './CtaSection';

export default function LandingContent() {
  return (
    <>
      <HeroSection />
      <GoalsSection />
      <StatsSection />
      <PricingSection />
      <TrainersSection />
      <AmenitiesSection />
      <CtaSection />
    </>
  );
}
