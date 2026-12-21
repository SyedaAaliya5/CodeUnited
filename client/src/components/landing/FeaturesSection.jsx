import { Reveal, SectionHeading } from '../common/index.js';
import { FEATURES } from '../../data/landingContent.js';
import { FeatureCard } from './FeatureCard.jsx';

export function FeaturesSection() {
  const featuredItems = FEATURES.filter((item) => item.featured);
  const standardItems = FEATURES.filter((item) => !item.featured);

  return (
    <section id="features" className="border-b border-border-subtle bg-canvas py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Capabilities"
            title="Everything you need to turn ambiguity into certainty."
            description="Ten purpose-built tools designed to evaluate client requests, surface blind spots, and protect project scope from first message to final sign-off."
          />
        </Reveal>

        {/* Spotlight pair */}
        <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2">
          {featuredItems.map((feature, index) => (
            <Reveal key={feature.id} delay={index * 70}>
              <FeatureCard feature={feature} />
            </Reveal>
          ))}
        </div>

        {/* Symmetrical 4 x 2 grid */}
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {standardItems.map((feature, index) => (
            <Reveal key={feature.id} delay={(index % 4) * 60}>
              <FeatureCard feature={feature} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
