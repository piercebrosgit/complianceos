'use client';

import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { SectionWrapper } from './section-wrapper';

const steps = [
  {
    number: '01',
    title: 'Set Up Your Framework',
    description:
      'Import your regulatory requirements, map controls to compliance frameworks, and define your organizational policies. Documentor\u2019s templates get you started in minutes.',
  },
  {
    number: '02',
    title: 'Monitor & Manage',
    description:
      'Track policy health, assess vendor risk, manage contracts, and monitor regulatory changes \u2014 all from a unified dashboard with real-time alerts.',
  },
  {
    number: '03',
    title: 'Report & Prove Compliance',
    description:
      'Generate audit-ready compliance reports, track evidence collection, and maintain a complete audit trail. Export to any format with one click.',
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.15, delayChildren: 0.2 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

export function HowItWorks() {
  return (
    <SectionWrapper id="how-it-works" className="bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            How It Works
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Get your GRC program running in three steps
          </h2>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="mx-auto max-w-2xl"
        >
          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              variants={itemVariants}
              className="relative flex gap-6 pb-12 last:pb-0"
            >
              {/* Timeline line */}
              {i < steps.length - 1 && (
                <div className="absolute left-[23px] top-14 bottom-0 w-px bg-brand/20" />
              )}

              {/* Step number */}
              <div className="flex shrink-0 items-start">
                <span className="text-5xl font-bold text-brand/20">
                  {step.number}
                </span>
              </div>

              {/* Content */}
              <div className="pt-2">
                <h3 className="mb-2 text-xl font-semibold">{step.title}</h3>
                <p className="leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </SectionWrapper>
  );
}
