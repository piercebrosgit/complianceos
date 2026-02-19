'use client';

import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface TestimonialCardProps {
  quote: string;
  name: string;
  title: string;
  company: string;
  initials: string;
}

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

export function TestimonialCard({
  quote,
  name,
  title,
  company,
  initials,
}: TestimonialCardProps) {
  return (
    <motion.div variants={itemVariants}>
      <Card className="h-full">
        <CardContent className="pt-6">
          <div className="mb-4 flex gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className="h-4 w-4 fill-yellow-400 text-yellow-400"
              />
            ))}
          </div>
          <p className="mb-6 italic leading-relaxed text-muted-foreground">
            &ldquo;{quote}&rdquo;
          </p>
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback className="bg-brand/10 text-brand text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold">{name}</p>
              <p className="text-xs text-muted-foreground">
                {title}, {company}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
