'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { SectionWrapper } from './section-wrapper';

export function CtaSection() {
  return (
    <SectionWrapper className="py-0 md:py-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-brand via-purple-600 to-indigo-700 px-8 py-16 text-center text-white sm:px-16 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to take control of your GRC program?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/80">
            Join hundreds of compliance teams who trust Documentor to manage
            policies, track risks, and prove compliance — all in one platform.
          </p>
          <div className="mt-8">
            <Button
              asChild
              size="lg"
              className="bg-white px-8 text-brand hover:bg-white/90"
            >
              <Link href="/signup">Get Started Free</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-white/60">
            No credit card required. Free for small teams.
          </p>
        </div>
      </div>
    </SectionWrapper>
  );
}
