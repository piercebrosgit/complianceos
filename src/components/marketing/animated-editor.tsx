'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  FileSignature,
  Building2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Activity,
} from 'lucide-react';

const sidebarItems = [
  { icon: Shield, label: 'Policies', active: false },
  { icon: ShieldCheck, label: 'Compliance', active: true },
  { icon: ShieldAlert, label: 'Risks', active: false },
  { icon: FileSignature, label: 'Contracts', active: false },
  { icon: Building2, label: 'Vendors', active: false },
];

const alerts = [
  {
    icon: AlertTriangle,
    text: 'HIPAA §164.312 — New amendment effective Mar 1',
    color: 'text-warning',
    bg: 'bg-warning/10',
  },
  {
    icon: CheckCircle2,
    text: 'SOC 2 Type II evidence collection complete',
    color: 'text-success',
    bg: 'bg-success/10',
  },
  {
    icon: Clock,
    text: 'Vendor risk assessment due: Acme Cloud Services',
    color: 'text-brand',
    bg: 'bg-brand/10',
  },
];

function useAnimatedCounter(target: number, duration: number, delay: number) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const startTime = Date.now() + delay;
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed < 0) return;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress >= 1) clearInterval(interval);
    }, 30);
    return () => clearInterval(interval);
  }, [target, duration, delay]);
  return count;
}

export function AnimatedDashboard() {
  const policyCount = useAnimatedCounter(47, 1200, 800);
  const complianceScore = useAnimatedCounter(94, 1400, 1000);
  const riskCount = useAnimatedCounter(12, 1000, 1200);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto w-full max-w-3xl"
    >
      <div className="overflow-hidden rounded-xl border bg-card shadow-2xl">
        {/* Title bar */}
        <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2">
          <div className="flex gap-1.5">
            <div className="h-3 w-3 rounded-full bg-red-400/60" />
            <div className="h-3 w-3 rounded-full bg-yellow-400/60" />
            <div className="h-3 w-3 rounded-full bg-green-400/60" />
          </div>
          <div className="flex flex-1 items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Activity className="h-3 w-3" />
            GRC Command Center
          </div>
        </div>

        {/* Main body */}
        <div className="flex min-h-[260px]">
          {/* Sidebar */}
          <div className="hidden w-44 border-r bg-muted/20 p-3 sm:block">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
              Navigation
            </p>
            {sidebarItems.map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-2 rounded px-2 py-1.5 text-xs ${
                  item.active
                    ? 'bg-brand/10 font-medium text-brand'
                    : 'text-muted-foreground/60'
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </div>
            ))}
          </div>

          {/* Content area */}
          <div className="flex-1 p-4">
            {/* Stat cards */}
            <div className="grid grid-cols-3 gap-3">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.9, duration: 0.4 }}
                className="rounded-lg border bg-card p-3"
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60">
                  Policies
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {policyCount}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-medium text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  Published
                </span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.0, duration: 0.4 }}
                className="rounded-lg border bg-card p-3"
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60">
                  Compliance
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-success">
                  {complianceScore}%
                </p>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full bg-success"
                    initial={{ width: 0 }}
                    animate={{ width: '94%' }}
                    transition={{ delay: 1.2, duration: 1, ease: 'easeOut' }}
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.1, duration: 0.4 }}
                className="rounded-lg border bg-card p-3"
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60">
                  Open Risks
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {riskCount}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-destructive/10 px-1.5 py-0.5 text-[10px] font-medium text-destructive">
                  <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                  3 Critical
                </span>
              </motion.div>
            </div>

            {/* Recent Alerts */}
            <div className="mt-4">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                Recent Alerts
              </p>
              <div className="space-y-1.5">
                {alerts.map((alert, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.6 + i * 0.2, duration: 0.4 }}
                    className="flex items-center gap-2 rounded-md border px-2.5 py-1.5"
                  >
                    <div className={`rounded p-1 ${alert.bg}`}>
                      <alert.icon className={`h-3 w-3 ${alert.color}`} />
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {alert.text}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Status bar */}
        <div className="flex items-center justify-between border-t bg-muted/30 px-3 py-1">
          <span className="text-[10px] text-muted-foreground/60">
            Last synced 2m ago
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            All frameworks up to date
          </span>
        </div>
      </div>
    </motion.div>
  );
}
