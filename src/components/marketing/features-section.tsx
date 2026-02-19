'use client';

import { motion } from 'framer-motion';
import {
  Shield,
  ClipboardCheck,
  ShieldAlert,
  FileSignature,
  Radar,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { SectionWrapper } from './section-wrapper';
import { FeatureCard } from './feature-card';

const features = [
  {
    icon: Shield,
    title: 'Policy Lifecycle Management',
    description:
      'Create, review, approve, and publish policies with built-in workflows. Track versions, set review schedules, and ensure nothing falls through the cracks.',
  },
  {
    icon: ClipboardCheck,
    title: 'Compliance Engine',
    description:
      'Map controls to frameworks like SOC 2, ISO 27001, and NIST. Auto-detect gaps, track evidence, and generate compliance reports on demand.',
  },
  {
    icon: ShieldAlert,
    title: 'Risk Register & Assessment',
    description:
      'Identify, score, and monitor risks across your organization. Automated risk scoring, heat maps, and trend analysis keep your team proactive.',
  },
  {
    icon: FileSignature,
    title: 'Contract Lifecycle',
    description:
      'Manage contracts from drafting through renewal. AI-powered clause extraction, expiration alerts, and obligation tracking.',
  },
  {
    icon: Radar,
    title: 'Regulatory Change Monitor',
    description:
      'Track regulatory and standards updates in real time. Get AI-powered impact analysis and suggested policy updates when rules change.',
  },
  {
    icon: Sparkles,
    title: 'AI Document Intelligence',
    description:
      'Draft policies, answer questionnaires, and generate compliance reports with AI. Built-in validation catches gaps before they become findings.',
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.2 },
  },
};

export function FeaturesSection() {
  return (
    <SectionWrapper id="solutions">
      <div id="features" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Platform
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            One platform for your entire GRC program
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            From policy creation to audit-ready reports, Documentor streamlines
            every aspect of governance, risk, and compliance.
          </p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </motion.div>
      </div>
    </SectionWrapper>
  );
}
