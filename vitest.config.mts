import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'packages/*/src/**/*.test.ts',
      'apps/mobile/src/**/*.test.ts',
      'apps/admin/src/**/*.test.ts',
      // Edge Function'ın saf bölümü. `index.ts` Deno'ya bağlı ve
      // buradan çalışmaz; karar veren kod bilerek ondan ayrıldı.
      'supabase/functions/**/*.test.ts',
      // Depo düzeyindeki değişmezler: analitik kataloğuyla mobil
      // kaynağın tutarlılığı. Mobil çalışma alanında duramıyor
      // çünkü Node tiplerine ihtiyacı var.
      'scripts/**/*.test.ts',
    ],
    environment: 'node',
    coverage: {
      include: ['packages/*/src/**/*.ts', 'apps/mobile/src/lib/i18n/**/*.ts'],
      exclude: ['packages/*/src/**/*.test.ts'],
    },
  },
});
