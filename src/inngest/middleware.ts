import { InngestMiddleware } from 'inngest';
import { createAdminClient } from '@/lib/supabase/admin';
import { logger } from '@/lib/utils/logger';

export const supabaseMiddleware = new InngestMiddleware({
  name: 'Supabase Admin Client',
  init() {
    const supabase = createAdminClient();
    return {
      onFunctionRun() {
        return {
          transformInput({ ctx }: { ctx: Record<string, unknown> }) {
            return {
              ctx: { ...ctx, supabase },
            };
          },
        };
      },
    };
  },
});

export const loggingMiddleware = new InngestMiddleware({
  name: 'Logging',
  init() {
    return {
      onFunctionRun({ fn }: { fn: { name: string } }) {
        const startTime = Date.now();
        logger.info(`[Inngest] Starting function: ${fn.name}`);
        return {
          afterExecution() {
            const duration = Date.now() - startTime;
            logger.info(`[Inngest] Completed function: ${fn.name}`, { duration });
          },
        };
      },
    };
  },
});
