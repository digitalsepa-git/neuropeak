import { spacing } from '@neuropeak/ui';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Icon } from '@/components/icons';
import { ExitOffer } from '@/components/paywall/exit-offer';
import { PlanCard } from '@/components/paywall/plan-card';
import { Button, Screen, Text, tapFeedback, useTheme } from '@/components/ui';
import { EXIT_OFFER_PLAN, billing, type Plan, type PlanId } from '@/lib/billing';
import { track } from '@/lib/analytics';
import { usePro } from '@/lib/billing/context';
import { usePlanText, useT } from '@/lib/i18n';
import { PRIVACY_URL, TERMS_URL } from '@/lib/links';
import type { StringKey } from '@/lib/i18n';
import { useRemoteConfig } from '@/lib/remote/context';

export type PaywallVariant = 'onboarding' | 'result' | 'generic';

const HEADLINES: Record<PaywallVariant, { title: StringKey; subtitle: StringKey }> = {
  onboarding: {
    title: 'paywall.onboarding.title',
    subtitle: 'paywall.onboarding.subtitle',
  },
  result: { title: 'paywall.result.title', subtitle: 'paywall.result.subtitle' },
  generic: { title: 'paywall.generic.title', subtitle: 'paywall.generic.subtitle' },
};

const BENEFITS: StringKey[] = [
  'paywall.benefit1',
  'paywall.benefit2',
  'paywall.benefit3',
  'paywall.benefit4',
  'paywall.benefit5',
];

type PaywallViewProps = {
  variant: PaywallVariant;
  /** Kullanıcı satın almadan çıktığında. */
  onDismiss: () => void;
  /** Satın alma tamamlandığında; verilmezse onDismiss çağrılır. */
  onPurchased?: () => void;
  /** Kapatınca indirimli teklif gösterilsin mi. */
  withExitOffer?: boolean;
};

export function PaywallView({
  variant,
  onDismiss,
  onPurchased,
  withExitOffer = true,
}: PaywallViewProps) {
  const theme = useTheme();
  const t = useT();
  const planText = usePlanText();
  const { purchase, restore } = usePro();
  const { getString } = useRemoteConfig();

  const [plans, setPlans] = useState<Plan[]>([]);
  // Çıkış teklifi de mağazadan geliyor: fiyatı katalogdan okusaydık
  // kullanıcıya ödeyeceğinden başka bir rakam söylemiş olurduk.
  const [exitOffer, setExitOffer] = useState<Plan>(EXIT_OFFER_PLAN);
  const [selected, setSelected] = useState<PlanId>('weekly');
  const [busy, setBusy] = useState(false);
  const [showExitOffer, setShowExitOffer] = useState(false);

  useEffect(() => {
    void billing.getPlans().then(setPlans);
    void billing.getExitOffer().then(setExitOffer);
  }, []);

  useEffect(() => {
    track('paywall_view', { variant });
  }, [variant]);

  const finishPurchase = useCallback(() => {
    if (onPurchased !== undefined) {
      onPurchased();
    } else {
      onDismiss();
    }
  }, [onDismiss, onPurchased]);

  const buy = useCallback(
    async (planId: PlanId) => {
      // Huninin son iki adımı. `purchase_start` mağaza ekranının
      // açılması demek, `purchase_complete` ödemenin tamamlanması:
      // ikisinin arasındaki fark "fiyatı görünce vazgeçti"yi
      // ölçüyor ve varyant karşılaştırmasında asıl aranan bu.
      track('purchase_start', { variant, plan: planId });

      setBusy(true);
      const outcome = await purchase(planId);
      setBusy(false);

      if (outcome.status === 'purchased') {
        track('purchase_complete', { variant, plan: planId });
        finishPurchase();
        return;
      }
      if (outcome.status === 'cancelled') {
        return;
      }

      Alert.alert(t('paywall.alertTitle'), t(`billing.${outcome.issue}`));
    },
    [finishPurchase, purchase, t, variant],
  );

  const onRestore = useCallback(async () => {
    setBusy(true);
    const outcome = await restore();
    setBusy(false);

    if (outcome.status === 'purchased') {
      finishPurchase();
      return;
    }
    if (outcome.status === 'cancelled') {
      return;
    }
    Alert.alert(t('paywall.restoreAlertTitle'), t(`billing.${outcome.issue}`));
  }, [finishPurchase, restore, t]);

  const close = useCallback(() => {
    tapFeedback();
    if (withExitOffer && !showExitOffer) {
      // Kapatmaya çalıştı ama çıkış teklifi araya girdi: paywall
      // kapanmadı, o yüzden olay da yok. Buraya yazmak her çıkış
      // teklifini bir vazgeçiş gibi gösterirdi.
      setShowExitOffer(true);
      return;
    }
    track('paywall_dismiss', { variant, exitOfferSeen: showExitOffer });
    onDismiss();
  }, [onDismiss, showExitOffer, variant, withExitOffer]);

  if (showExitOffer) {
    return (
      <ExitOffer
        plan={exitOffer}
        busy={busy}
        onAccept={() => void buy(exitOffer.id)}
        onDismiss={() => {
          track('paywall_dismiss', { variant, exitOfferSeen: true });
          onDismiss();
        }}
      />
    );
  }

  const selectedPlan = plans.find((plan) => plan.id === selected);
  const ctaLabel =
    selectedPlan?.trialDays !== undefined
      ? t('paywall.trialCta', { days: selectedPlan.trialDays })
      : t('common.continueAction');

  const headline = HEADLINES[variant];
  // Panelden yazılan başlık varsa onu kullan; boşsa varyantın kendi
  // başlığı kalır.
  const remoteTitle = getString('paywall.title');
  const title = remoteTitle.length > 0 ? remoteTitle : t(headline.title);

  return (
    <Screen scroll>
      {/* Apple abonelik sayfalarında gezinme çubuğu değil, içeriğin
          üstünde yüzen bir kapat düğmesi kullanıyor; biz de öyle
          yapıyoruz. Değişen şey düğmenin kendisi: metin olarak
          yazılmış bir "✕" değil, sistemin `xmark.circle.fill`
          sembolü. Ölçeği, kalınlığı ve dolgusu Dinamik Tip'le
          birlikte değişiyor ve her iOS sürümünde o sürümün çizimi
          geliyor. */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          hitSlop={12}
          onPress={close}
        >
          <SymbolView name="xmark.circle.fill" size={28} tintColor={theme.colors.textMuted} />
        </Pressable>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => void onRestore()}>
          <Text variant="caption" color="textMuted">
            {t('paywall.restore')}
          </Text>
        </Pressable>
      </View>

      <Animated.View entering={FadeIn.duration(260)} style={styles.header}>
        <Text variant="overline" color="brand">
          {t('paywall.brand')}
        </Text>
        <Text variant="title">{title}</Text>
        <Text variant="bodySmall" color="textSecondary">
          {t(headline.subtitle)}
        </Text>
      </Animated.View>

      <View style={styles.benefits}>
        {BENEFITS.map((benefit) => (
          <View key={benefit} style={styles.benefit}>
            <Icon name="check" color={theme.colors.success} size={18} strokeWidth={2.4} />
            <Text variant="body" style={styles.benefitText}>
              {t(benefit)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.plans}>
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            selected={selected === plan.id}
            onPress={() => setSelected(plan.id)}
          />
        ))}
      </View>

      <Button label={ctaLabel} loading={busy} onPress={() => void buy(selected)} />

      {/* App Store, fiyat ve yenileme koşullarının paywall'da görünmesini şart koşuyor. */}
      <Text variant="caption" color="textMuted" align="center" style={styles.disclosure}>
        {selectedPlan === undefined
          ? ''
          : selectedPlan.trialDays !== undefined
            ? t('paywall.disclosureTrial', {
                days: selectedPlan.trialDays,
                price: selectedPlan.priceLabel,
                period: planText.period(selectedPlan),
              })
            : t('paywall.disclosurePlain', {
                price: selectedPlan.priceLabel,
                period: planText.period(selectedPlan),
              })}{' '}
        {t('paywall.cancelNote')}
      </Text>

      <View style={styles.links}>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(TERMS_URL)}>
          <Text variant="caption" color="textMuted">
            {t('paywall.terms')}
          </Text>
        </Pressable>
        <Text variant="caption" color="textMuted">
          ·
        </Text>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(PRIVACY_URL)}>
          <Text variant="caption" color="textMuted">
            {t('paywall.privacy')}
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  benefit: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  benefitText: {
    flex: 1,
  },
  benefits: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  disclosure: {
    marginTop: spacing.md,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.xl,
  },
  links: {
    flexDirection: 'row',
    gap: spacing.xs,
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  plans: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
});
