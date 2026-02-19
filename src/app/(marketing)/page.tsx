import type { Metadata } from 'next';
import { HeroSection } from '@/components/marketing/hero-section';
import { LogoBar } from '@/components/marketing/logo-bar';
import { FeaturesSection } from '@/components/marketing/features-section';
import { HowItWorks } from '@/components/marketing/how-it-works';
import { Testimonials } from '@/components/marketing/testimonials';
import { PricingSection } from '@/components/marketing/pricing-section';
import { CtaSection } from '@/components/marketing/cta-section';

export const metadata: Metadata = {
  title: 'Documentor — AI-Powered GRC & Compliance Platform',
  description:
    'Manage policies, track compliance, monitor regulatory changes, and assess risk — all in one AI-powered platform. Built for modern GRC teams.',
  keywords: [
    'GRC',
    'governance risk compliance',
    'policy management',
    'compliance automation',
    'risk register',
    'regulatory monitoring',
    'contract management',
    'vendor risk',
    'audit trail',
  ],
  openGraph: {
    title: 'Documentor — AI-Powered GRC & Compliance Platform',
    description:
      'Manage policies, track compliance, monitor regulatory changes, and assess risk — all in one AI-powered platform.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Documentor — AI-Powered GRC & Compliance Platform',
    description:
      'Manage policies, track compliance, monitor regulatory changes, and assess risk — all in one AI-powered platform.',
  },
};

export default function LandingPage() {
  return (
    <>
      <HeroSection />
      <LogoBar />
      <FeaturesSection />
      <HowItWorks />
      <Testimonials />
      <PricingSection />
      <CtaSection />
    </>
  );
}
