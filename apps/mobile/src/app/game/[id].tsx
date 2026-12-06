import {
  DIFFICULTY_MULTIPLIERS,
  resumeLevel,
  xpForGameRound,
  type Difficulty,
} from '@neuropeak/core';
import { categoryAccent, radius, spacing } from '@neuropeak/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { track } from '@/lib/analytics';
import { useNativeHeader } from '@/lib/navigation/use-native-header';

import { GameShell } from '@/components/game/game-shell';
import { Icon } from '@/components/icons';
import { RewardedAdCard } from '@/components/rewarded-ad-card';
import {
  Badge,
  Button,
  Card,
  Chip,
  Screen,
  Text,
  ThemeProvider,
  tapFeedback,
  useTheme,
} from '@/components/ui';
import { componentFor } from '@/games/registry';
import { useContent } from '@/lib/content/context';
import type { RoundOutcome } from '@/games/types';
import { useAds } from '@/lib/ads/context';
import { useI18n, useLabels, useT } from '@/lib/i18n';
import { useProgress } from '@/lib/progress/context';

type Phase = 'briefing' | 'playing' | 'result';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const { localized } = useI18n();
  const labels = useLabels();
  const { recordGameRound, gameProgress } = useProgress();
  const { afterRound } = useAds();

  /** Tamamlanmamış turu "tamamladın" diye göstermemek için. */
  const resultSummary = (mode: 'levels' | 'timed', result: RoundOutcome): string => {
    if (!result.completed) {
      return mode === 'levels' ? t('game.levelNotFinished') : t('game.roundNotFinished');
    }
    return mode === 'levels'
      ? t('game.levelReached', { level: result.level })
      : t('game.roundsFinished', { count: result.level });
  };

  // İçerik katalogdan (gerekirse veritabanından), oyunu çizen
  // bileşen kayıt defterinden: metin veri, ekran kod.
  const catalogue = useContent();
  const content = catalogue.games.find((item) => item.id === (id ?? ''));
  const Component = content === undefined ? undefined : componentFor(content.id);
  const game = content === undefined || Component === undefined ? undefined : content;

  const [phase, setPhase] = useState<Phase>('briefing');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [status, setStatus] = useState<RoundOutcome>({ score: 0, level: 1, completed: false });
  const [outcome, setOutcome] = useState<RoundOutcome | null>(null);
  const [xpEarned, setXpEarned] = useState(0);
  const [leaving, setLeaving] = useState(false);
  /** Kalınan seviyeden devam etmek yerine baştan oynama isteği. */
  const [fromStart, setFromStart] = useState(false);

  const record = gameProgress(id ?? '');

  /**
   * Ödül ekranından çıkışta reklam.
   *
   * Tur biter biter göstermek kazanılan XP'nin üstünü kapatıyordu;
   * kullanıcı ödülünü gördükten sonra, ekrandan ayrılırken gösteriliyor.
   */
  const leaveResult = useCallback(
    (next: () => void) => {
      setLeaving(true);
      void afterRound().finally(() => {
        setLeaving(false);
        next();
      });
    },
    [afterRound],
  );

  const onFinish = useCallback(
    (result: RoundOutcome) => {
      if (game === undefined) return;

      track('game_complete', {
        game: game.id,
        category: game.category,
        difficulty,
        level: result.level,
        completed: result.completed,
      });

      setOutcome(result);
      setXpEarned(xpForGameRound({ baseXp: game.baseXp, difficulty, completed: result.completed }));
      setPhase('result');

      void recordGameRound({
        gameId: game.id,
        category: game.category,
        difficulty,
        completed: result.completed,
        baseXp: game.baseXp,
        mode: game.mode,
        level: result.level,
        score: result.score,
      });
    },
    [difficulty, game, recordGameRound],
  );

  // Başlık yalnızca brifingde: oyun oynanırken ekranın tamamı
  // oyunun ve çıkış GameShell'in kendi düğmesinden yapılıyor.
  useNativeHeader({
    shown: game !== undefined && phase === 'briefing',
    title: game === undefined ? '' : localized(game.title),
  });

  if (game === undefined) {
    return (
      <Screen>
        <View style={styles.centered}>
          <Text variant="heading">{t('game.notFound')}</Text>
          <Button label={t('common.goBack')} variant="secondary" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  if (phase === 'briefing') {
    const accent = categoryAccent[game.category];
    const resume = resumeLevel(record, game);
    // Seviyeli oyunda kalınan yer bir seçim sunuyor; süreli oyunda
    // seviye yok, gösterilecek tek şey en iyi skor.
    const canResume = game.mode === 'levels' && resume > 1;

    return (
      <Screen scroll>
        <View style={[styles.cover, { backgroundColor: `${accent}1F` }]}>
          <View style={[styles.coverDot, { backgroundColor: accent }]} />
        </View>

        <Text variant="title" align="center">
          {localized(game.title)}
        </Text>
        <Text variant="bodySmall" color="textSecondary" align="center" style={styles.description}>
          {localized(game.description)}
        </Text>

        {record.plays > 0 && (
          <>
            <Text variant="overline" color="textMuted" style={styles.sectionLabel}>
              {t('game.yourRecord')}
            </Text>
            <Card padding="md">
              <View style={styles.recordRow}>
                <Text variant="bodyStrong">
                  {game.mode === 'levels'
                    ? t('games.levelOf', { level: resume, total: game.totalLevels })
                    : t('games.bestScore', { score: record.bestScore })}
                </Text>
                <Text variant="caption" color="textMuted">
                  {t('game.playCount', { count: record.plays })}
                </Text>
              </View>
              {canResume && (
                <View style={styles.recordChips}>
                  <Chip
                    label={t('game.resumeAt', { level: resume })}
                    selected={!fromStart}
                    onPress={() => setFromStart(false)}
                  />
                  <Chip
                    label={t('game.fromStart')}
                    selected={fromStart}
                    onPress={() => setFromStart(true)}
                  />
                </View>
              )}
            </Card>
          </>
        )}

        <Text variant="overline" color="textMuted" style={styles.sectionLabel}>
          {t('game.chooseDifficulty')}
        </Text>
        <View style={styles.difficulties}>
          {DIFFICULTIES.map((item) => {
            const selected = difficulty === item;
            const bonus = Math.round((DIFFICULTY_MULTIPLIERS[item] - 1) * 100);

            return (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  tapFeedback();
                  setDifficulty(item);
                }}
                style={[
                  styles.difficultyCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: selected ? theme.colors.brand : theme.colors.border,
                    borderWidth: selected ? 2 : 1,
                  },
                ]}
              >
                <Badge
                  label={
                    bonus === 0
                      ? t('game.difficultyStandard')
                      : t('game.difficultyBonus', { percent: bonus })
                  }
                  tone={selected ? 'brand' : 'neutral'}
                />
                <Text variant="subheading" color={selected ? 'brand' : 'textPrimary'}>
                  {labels.difficulty(item)}
                </Text>
                <Text variant="caption" color="textMuted" align="center">
                  {labels.difficultyHint(item)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text variant="overline" color="textMuted" style={styles.sectionLabel}>
          {t('game.skillsLabel')}
        </Text>
        <View style={styles.skills}>
          {game.skills.map((skill) => (
            <Card key={skill.en} padding="sm">
              <View style={styles.skillRow}>
                <Icon name="check" color={theme.colors.success} size={16} strokeWidth={2.4} />
                <Text variant="bodySmall">{localized(skill)}</Text>
              </View>
            </Card>
          ))}
        </View>

        <View style={styles.startButton}>
          <Button
            label={t('game.start')}
            onPress={() => {
              track('game_start', {
                game: game.id,
                category: game.category,
                difficulty,
                fromStart,
              });
              setStatus({ score: 0, level: 1, completed: false });
              setPhase('playing');
            }}
          />
        </View>
      </Screen>
    );
  }

  if (phase === 'playing') {
    const Game = Component as NonNullable<typeof Component>;
    // Süreli oyunlar kendi etiketini (geri sayım) bildirir.
    const progressLabel =
      status.label ??
      (game.mode === 'levels'
        ? t('common.levelLabel', { level: status.level })
        : t('game.roundLabel', { round: status.level }));

    return (
      <ThemeProvider name="dark">
        <GameShell
          progressLabel={progressLabel}
          score={status.score}
          instruction={localized(game.instruction)}
          onExit={() => setPhase('result')}
        >
          <Game
            difficulty={difficulty}
            startLevel={fromStart ? 1 : resumeLevel(record, game)}
            onProgress={setStatus}
            onFinish={onFinish}
          />
        </GameShell>
      </ThemeProvider>
    );
  }

  const result = outcome ?? status;

  return (
    <Screen scroll>
      <Animated.View entering={FadeInDown.duration(280)} style={styles.resultHeader}>
        <Text variant="overline" color="textMuted">
          {localized(game.title)}
        </Text>
        <Text variant="display" color="brand">
          {result.score}
        </Text>
        <Text variant="bodySmall" color="textSecondary">
          {resultSummary(game.mode, result)}
        </Text>
      </Animated.View>

      <Card padding="lg">
        <View style={styles.rewardRow}>
          <View style={styles.reward}>
            <Text variant="heading" color="brand">
              +{xpEarned}
            </Text>
            <Text variant="caption" color="textMuted">
              {t('common.xp')}
            </Text>
          </View>
          <View style={[styles.rewardDivider, { backgroundColor: theme.colors.border }]} />
          <View style={styles.reward}>
            <Text variant="heading" color="brand">
              +{result.completed ? 1 : 0}
            </Text>
            <Text variant="caption" color="textMuted">
              {t('common.stars')}
            </Text>
          </View>
        </View>
      </Card>

      <View style={styles.rewardedAd}>
        <RewardedAdCard />
      </View>

      <View style={styles.resultActions}>
        <Button
          label={t('game.playAgain')}
          loading={leaving}
          onPress={() =>
            leaveResult(() => {
              setOutcome(null);
              setStatus({ score: 0, level: 1, completed: false });
              setPhase('briefing');
            })
          }
        />
        <Button
          label={t('common.done')}
          variant="ghost"
          size="md"
          disabled={leaving}
          onPress={() => leaveResult(() => router.back())}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backIcon: {
    transform: [{ rotate: '180deg' }],
    width: 22,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
    justifyContent: 'center',
  },
  cover: {
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: radius.xl,
    height: 120,
    justifyContent: 'center',
    marginBottom: spacing.lg,
    marginTop: spacing.md,
    width: 120,
  },
  coverDot: {
    borderRadius: radius.pill,
    height: 36,
    width: 36,
  },
  description: {
    marginTop: spacing.xs,
  },
  difficulties: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  difficultyCard: {
    alignItems: 'center',
    borderRadius: radius.md,
    flex: 1,
    gap: spacing.xs2,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
  },
  recordChips: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  recordRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  resultActions: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  resultHeader: {
    alignItems: 'center',
    gap: spacing.xs2,
    paddingBottom: spacing.lg,
    paddingTop: spacing.xl,
  },
  reward: {
    alignItems: 'center',
    flex: 1,
  },
  rewardDivider: {
    height: 32,
    width: 1,
  },
  rewardRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  rewardedAd: {
    marginTop: spacing.sm,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  skillRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
  skills: {
    gap: spacing.xs,
  },
  startButton: {
    marginTop: spacing.xl,
  },
});
