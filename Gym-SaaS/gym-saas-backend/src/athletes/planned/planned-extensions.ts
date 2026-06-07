/**
 * Anchor for future bounded contexts. New entities should reference:
 * - athleteId: uuid
 * - organizationId: uuid (denormalized for tenant queries; matches Athlete.organizationId)
 *
 * Planned:
 * - Badges (earned awards / achievements)
 * - Performance (sessions, PRs, benchmarks)
 * - Subscriptions (membership plans, billing linkage)
 */
export const ATHLETE_EXTENSION_FK = {
  athleteId: 'athleteId',
  organizationId: 'organizationId',
} as const;
