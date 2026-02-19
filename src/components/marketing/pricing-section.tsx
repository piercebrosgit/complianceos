'use client';

import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { SectionWrapper } from './section-wrapper';
import { PricingCard } from './pricing-card';

const tiers = [
  {
    name: 'Starter',
    price: 'Free',
    description: 'For small teams getting started with GRC.',
    features: [
      'Up to 10 policies',
      'Basic compliance mapping',
      'Risk register (up to 25 risks)',
      'Community support',
    ],
    cta: 'Get Started',
    ctaHref: '/signup',
  },
  {
    name: 'Professional',
    price: '$49',
    period: 'mo',
    description: 'Full-featured GRC for growing organizations.',
    features: [
      'Unlimited policies & risks',
      'Full compliance engine (SOC 2, ISO 27001, NIST)',
      'Contract lifecycle management',
      'Regulatory change monitoring',
      'Vendor risk assessments',
      'Priority support',
    ],
    cta: 'Get Started',
    ctaHref: '/signup',
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    description: 'For organizations with advanced GRC requirements.',
    features: [
      'Everything in Professional',
      'SSO & SAML',
      'Custom frameworks',
      'API access & integrations',
      'Dedicated account manager',
      'Full audit trail & evidence vault',
    ],
    cta: 'Contact Sales',
    ctaHref: '#',
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.2 },
  },
};

export function PricingSection() {
  return (
    <SectionWrapper id="pricing" className="bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Pricing
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Start free and scale as your team grows. No hidden fees.
          </p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {tiers.map((tier) => (
            <PricingCard key={tier.name} {...tier} />
          ))}
        </motion.div>
      </div>
    </SectionWrapper>
  );
}
