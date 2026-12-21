import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BenefitsSection,
  FeaturesSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  ProblemSection,
  SolutionSection,
} from '../components/landing/index.js';
import { LandingLayout } from '../layouts/index.js';

export function HomePage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (target) {
      // Wait one frame for layout readiness
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [hash]);

  return (
    <LandingLayout>
      <HeroSection />
      <ProblemSection />
      <SolutionSection />
      <FeaturesSection />
      <HowItWorksSection />
      <BenefitsSection />
      <FinalCtaSection />
    </LandingLayout>
  );
}
