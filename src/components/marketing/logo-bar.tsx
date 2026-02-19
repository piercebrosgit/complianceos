'use client';

import { SectionWrapper } from './section-wrapper';

const logos = [
  'Acme Corp',
  'Globex',
  'Initech',
  'Umbrella',
  'Stark Industries',
  'Wayne Enterprises',
];

export function LogoBar() {
  return (
    <SectionWrapper className="py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="mb-8 text-center text-sm font-medium text-muted-foreground">
          Trusted by compliance teams at leading organizations
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
          {logos.map((name) => (
            <div
              key={name}
              className="text-lg font-bold tracking-tight text-muted-foreground/40 transition-opacity hover:opacity-70"
            >
              {name}
            </div>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}
