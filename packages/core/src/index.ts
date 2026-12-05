export {
  AXIS_SCORE_MAX,
  AXIS_SCORE_MIN,
  AXIS_WEIGHTS,
  BRAIN_AXES,
  type BrainAxis,
  type BrainMap,
} from './domain/brain-axes';

export {
  DIFFICULTY_MULTIPLIERS,
  GAME_CATEGORIES,
  GAME_CATEGORY_META,
  type Difficulty,
  type GameCategory,
  type GameCategoryMeta,
  type GameMode,
} from './domain/categories';

export { clamp, lerp, standardNormalCdf } from './utils/math';

export {
  MAX_ATTEMPTS,
  MAX_QUEUE_SIZE,
  backoffMs,
  dueItems,
  enqueue,
  markFailed,
  markSucceeded,
  pendingCount,
  type NewOutboxItem,
  type OutboxItem,
} from './sync/outbox';

export { createRng, sample, seedFromString, shuffle, type Rng } from './random';

export {
  DEFAULT_NORM,
  DEFAULT_SCORING_CONFIG,
  IQ_MAX,
  IQ_MIN,
  REPORT_DIMENSIONS,
  bandForIq,
  dimensionOf,
  scoreTest,
  type AnsweredQuestion,
  QUESTION_KINDS,
  type QuestionKind,
  type ReportDimension,
  type ScoreBand,
  type ScoreResult,
  type ScoringConfig,
  type ScoringNorm,
} from './scoring/score';

export {
  MAX_LEVEL,
  levelForXp,
  levelProgress,
  totalXpForLevel,
  type LevelProgress,
} from './gamification/levels';

export {
  EMPTY_STREAK,
  STREAK_MILESTONES,
  isStreakAlive,
  recordActivity,
  toDateKey,
  type StreakOutcome,
  type StreakState,
} from './gamification/streak';

export {
  BASE_GAME_XP,
  DAILY_REWARDED_AD_LIMIT,
  STAR_COSTS,
  STAR_REWARDS,
  TEST_COMPLETION_XP,
  xpForGameRound,
  xpForTestCompletion,
} from './gamification/rewards';

export {
  DAILY_TASK_COUNT,
  applyTaskEvent,
  completedTaskCount,
  describeTaskTarget,
  pickDailyTasks,
  type DailyTask,
  type DailyTaskTemplate,
  type TaskEvent,
  type TaskMetric,
} from './gamification/daily-tasks';

export {
  TUBE_CAPACITY,
  canPour,
  colorCountForLevel,
  generateLiquidSort,
  isSolvable,
  isSolved,
  pour,
  type LiquidSortPuzzle,
  type Tube,
} from './puzzles/liquid-sort';

export {
  MATRIX_SHAPES,
  generateMatrixPuzzle,
  visualKey,
  visuallyEqual,
  type MatrixCell,
  type MatrixPuzzle,
  type MatrixShape,
} from './puzzles/matrix';

export {
  COMPARISON_KINDS,
  chainLengthForLevel,
  generateLogicChain,
  type ComparisonKind,
  type ComparisonText,
  type LogicChainBank,
  type LogicChainName,
  type LogicChainPuzzle,
} from './puzzles/logic-chain';

export {
  NUMBER_SERIES_RULES,
  generateNumberSeries,
  type NumberSeriesPuzzle,
  type NumberSeriesRule,
} from './puzzles/number-series';

export {
  generateTargetNumber,
  solveTargetNumber,
  type TargetNumberPuzzle,
} from './puzzles/target-number';

export {
  generateQuickMath,
  type QuickMathDifficulty,
  type QuickMathProblem,
} from './puzzles/quick-math';

export {
  boundsOf,
  generateChiralShape,
  growShape,
  isChiral,
  mirror,
  normalize,
  rotate,
  rotateTimes,
  rotations,
  sameUpToRotation,
  shapeKey,
  type Cell,
  type Shape,
} from './puzzles/shapes';

export {
  PAPER_SIZE,
  generatePaperFold,
  patternKey,
  unfold,
  type FoldAxis,
  type HolePattern,
  type PaperFoldPuzzle,
} from './puzzles/paper-fold';

export {
  anagramLengthForLevel,
  generateAnagram,
  generateWordAnalogy,
  generateWordPair,
  type AnagramEntry,
  type AnagramPuzzle,
  type AnalogyEntry,
  type AnalogyPuzzle,
  type WordPairEntry,
  type WordPairMode,
  type WordPairPuzzle,
} from './puzzles/words';

export {
  edgeKey,
  generateOneLine,
  hasEulerPath,
  type Edge,
  type OneLinePuzzle,
} from './puzzles/one-line';

export {
  WALL_EAST,
  WALL_NORTH,
  WALL_SOUTH,
  WALL_WEST,
  generateMaze,
  isBlocked,
  mazeSizeForLevel,
  solveMaze,
  type MazePuzzle,
} from './puzzles/maze';

export {
  connectPairsForLevel,
  connectSizeForLevel,
  generateConnect,
  isConnectSolved,
  neighbourCells,
  type ConnectPair,
  type ConnectPuzzle,
} from './puzzles/connect';

export {
  generateQuickDecision,
  type QuickDecisionDifficulty,
  type QuickDecisionKind,
  type QuickDecisionTrial,
} from './puzzles/quick-decision';

export { toTurkishUpper, turkishAblativeSuffix, turkishDativeSuffix } from './utils/turkish';

export {
  generateGridRecall,
  generateNBack,
  gridRecallCountForLevel,
  gridRecallSizeForLevel,
  nBackLevel,
  type GridRecallPuzzle,
  type NBackSequence,
} from './puzzles/memory-tasks';

export {
  BALL_RADIUS,
  FIELD,
  generateTracking,
  stepTracking,
  trackingBallsForLevel,
  trackingTargetsForLevel,
  type Ball,
  type TrackingRound,
} from './puzzles/tracking';

export {
  generateBalance,
  type BalanceHint,
  type BalancePuzzle,
  type BalanceShape,
} from './puzzles/balance';

export {
  canPlaceTile,
  generateTiling,
  tileCells,
  tilingShapeForLevel,
  type TilingPiece,
  type TilingPlacement,
  type TilingPuzzle,
} from './puzzles/tiling';

export {
  EMPTY_BRAIN_MAP,
  FALL_RATE,
  INITIAL_AXIS_SCORE,
  RISE_RATE,
  applyRoundToBrainMap,
  axisForCategory,
  categoriesForAxis,
  neuropeakScore,
  roundPerformance,
  strongestAxis,
  weakestAxis,
  type RoundPerformanceInput,
} from './gamification/brain-map';

export {
  HISTORY_DAYS,
  lastDays,
  rankCategories,
  recordCategoryRound,
  recordDayActivity,
  type CategoryCounts,
  type DayActivity,
} from './gamification/activity';

export {
  EMPTY_GAME_RECORD,
  gameRecord,
  hasPlayed,
  pickSuggestedGame,
  playedGameCount,
  recentlyPlayed,
  recordGameResult,
  resumeLevel,
  type GameProgress,
  type GameRecord,
} from './gamification/game-progress';

export {
  GROUP_SIZE,
  LEAGUE_TIERS,
  PROMOTION_COUNT,
  RELEGATION_COUNT,
  remainingTime,
  type RemainingTime,
  generatePracticeCohort,
  msUntilWeekEnd,
  outcomeForRank,
  standings,
  tierAfter,
  weekProgress,
  weekStartKey,
  xpToPromotion,
  type LeagueMember,
  type LeagueOutcome,
  type LeagueStanding,
  type LeagueTier,
} from './gamification/league';

export {
  badgeProgress,
  badgeTierLabel,
  describeBadgeRequirement,
  isBadgeEarned,
  newlyEarnedBadges,
  showcaseOrder,
  starsForBadges,
  type BadgeContext,
  type BadgeDefinition,
  type BadgeProgress,
  type BadgeRequirement,
  type BadgeTier,
} from './gamification/badges';

export {
  audienceFor,
  describeRule,
  describeSegment,
  matchesRule,
  matchesSegment,
  type Segment,
  type SegmentRule,
  type UserSnapshot,
} from './crm/segments';

export {
  PUSH_BODY_MAX,
  PUSH_TITLE_MAX,
  isCampaignReady,
  previewText,
  validateCampaign,
  type PushCampaign,
  type PushIssue,
  type PushMessage,
} from './crm/push';

export {
  DEFAULT_REMOTE_CONFIG,
  REMOTE_KEYS,
  experimentVariant,
  findRemoteKey,
  isValidRemoteValue,
  isVersionBelow,
  mergeRemoteConfig,
  remoteBoolean,
  remoteNumber,
  remoteString,
  type RemoteConfig,
  type RemoteKeyDefinition,
  type RemoteValue,
} from './remote/config';

export {
  ACTIVATION_FUNNEL,
  ANALYTICS_EVENTS,
  countByEvent,
  funnel,
  retention,
  type AnalyticsEvent,
  type AnalyticsRecord,
  type FunnelResult,
  type FunnelStep,
} from './analytics/events';

export {
  GRACE_ROUNDS,
  INTERSTITIAL_COOLDOWN_MS,
  canWatchRewardedAd,
  rewardedAdsRemaining,
  shouldShowInterstitial,
  type InterstitialInput,
} from './ads/pacing';

export {
  APP_LANGUAGES,
  LANGUAGE_NAMES,
  parseLanguage,
  pickLocalized,
  resolveLanguage,
  toUpperCaseIn,
  type AppLanguage,
  type Localized,
} from './i18n/language';

export { firstCountryCode, normalizeCountryCode } from './i18n/country';

export {
  FIGURE_ATTRIBUTES,
  FIGURE_LAYOUTS,
  GLYPH_FILLS,
  GLYPH_ROTATIONS,
  GLYPH_SHAPES,
  GLYPH_TONES,
  attributeOf,
  attributeRule,
  figureKey,
  hasDiscoverableRule,
  isAmbiguousGlyph,
  ruleSignature,
  satisfiesAllRules,
  sameFigure,
  type ContentFigure,
  type AttributeRule,
  type FigureAttribute,
  type FigureGlyph,
  type FigureLayout,
  type GlyphFill,
  type GlyphRotation,
  type GlyphShape,
  type GlyphTone,
  type RuleSignature,
  type VisualQuestion,
} from './content/figures';

export {
  BRAIN_AGE_MAX,
  BRAIN_AGE_MEASURES,
  BRAIN_AGE_MIN,
  MEANINGFUL_SPREAD,
  brainAge,
  focusScore,
  measureSpread,
  median,
  memoryScore,
  overallScore,
  rankMeasures,
  reactionScore,
  speedScore,
  type BrainAgeMeasure,
  type BrainAgeScores,
} from './scoring/brain-age';

export {
  MEANINGFUL_TRAIT_SPREAD,
  rankOutcomes,
  rankTraits,
  scoreProfile,
  traitSpread,
  type OutcomeMatch,
  type ProfileOption,
  type ProfileOutcomeShape,
  type ProfileQuestionShape,
  type TraitScores,
  type TraitWeights,
} from './scoring/profile';
