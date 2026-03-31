/**
 * Future extensions:
 * - Automatic badge assignment rules (e.g. based on performance thresholds)
 * - Ranking system per athlete category (belt tiers, XP, etc.)
 * - Leaderboards per organization (and potentially per program/category)
 *
 * Implementation idea:
 * - Store rule definitions separately (BadgeRule + BadgeRuleCondition)
 * - Run async jobs when new performance records are created
 */
export const BADGES_PERFORMANCE_FUTURE = {
  automaticBadgeAssignment: true,
  rankingSystem: true,
  leaderboards: true,
} as const;

