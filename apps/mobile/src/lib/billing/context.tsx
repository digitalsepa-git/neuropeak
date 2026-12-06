import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { ensureSession } from '../session';
import { billing } from './index';
import type { PlanId, PurchaseOutcome } from './types';

type ProState = {
  readonly isPro: boolean;
  readonly expiresAt: string | null;
  readonly ready: boolean;
  purchase: (planId: PlanId) => Promise<PurchaseOutcome>;
  restore: () => Promise<PurchaseOutcome>;
  refresh: () => Promise<void>;
};

const ProContext = createContext<ProState>({
  isPro: false,
  expiresAt: null,
  ready: false,
  purchase: () => Promise.resolve({ status: 'unavailable', issue: 'store_not_ready' }),
  restore: () => Promise.resolve({ status: 'unavailable', issue: 'store_not_ready' }),
  refresh: () => Promise.resolve(),
});

export function ProProvider({ children }: { children: ReactNode }) {
  const [isPro, setIsPro] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const entitlement = await billing.getEntitlement();
    setIsPro(entitlement.isPro);
    setExpiresAt(entitlement.expiresAt);
    setReady(true);
  }, []);

  useEffect(() => {
    // Yetki durumu dış bir sistemden (mağaza SDK'sı) okunur; bu,
    // efektin tam da yapması gereken iş.
    void (async () => {
      // Önce kimlik, sonra okuma. Mağaza hesabını kullanıcı kimliğimize
      // bağlamak yetkinin sunucuya ulaşmasının tek yolu: webhook olayı
      // `app_user_id` ile geliyor ve bağlanmamış bir hesapta o kimlik
      // RevenueCat'in ürettiği anonim dize oluyor.
      const userId = await ensureSession();
      if (userId !== null) {
        await billing.identify(userId);
      }
      await refresh();
    })();

    // Yenileme, iptal, iade ve deneme bitişi uygulamanın dışında
    // oluyor; SDK durum değişince haber veriyor.
    return billing.subscribe(() => {
      void refresh();
    });
  }, [refresh]);

  const purchase = useCallback(
    async (planId: PlanId) => {
      const outcome = await billing.purchase(planId);
      if (outcome.status === 'purchased') {
        await refresh();
      }
      return outcome;
    },
    [refresh],
  );

  const restore = useCallback(async () => {
    const outcome = await billing.restore();
    if (outcome.status === 'purchased') {
      await refresh();
    }
    return outcome;
  }, [refresh]);

  const value = useMemo<ProState>(
    () => ({ isPro, expiresAt, ready, purchase, restore, refresh }),
    [expiresAt, isPro, purchase, ready, refresh, restore],
  );

  return <ProContext value={value}>{children}</ProContext>;
}

export function usePro(): ProState {
  return use(ProContext);
}
