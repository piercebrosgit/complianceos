'use client';

import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { SectionWrapper } from './section-wrapper';
import { TestimonialCard } from './testimonial-card';

const testimonials = [
  {
    quote:
      'We went from spreadsheets and shared drives to a single source of truth for our entire GRC program. The compliance mapping alone saved us weeks of audit prep.',
    name: 'Rachel Torres',
    title: 'Chief Compliance Officer',
    company: 'Meridian Financial',
    initials: 'RT',
  },
  {
    quote:
      'The regulatory change monitor flagged a critical HIPAA update before our legal team even knew about it. Documentor is our early warning system.',
    name: 'David Kim',
    title: 'CISO',
    company: 'Elevate Health',
    initials: 'DK',
  },
  {
    quote:
      'Contract management was our biggest pain point. Now we have automated expiration alerts, clause extraction, and obligation tracking \u2014 all tied back to our compliance framework.',
    name: 'Priya Sharma',
    title: 'Head of Legal',
    company: 'Atlas Logistics',
    initials: 'PS',
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.2 },
  },
};

export function Testimonials() {
  return (
    <SectionWrapper>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Testimonials
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Trusted by GRC teams everywhere
          </h2>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {testimonials.map((t) => (
            <TestimonialCard key={t.name} {...t} />
          ))}
        </motion.div>
      </div>
    </SectionWrapper>
  );
}
