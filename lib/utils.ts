import { clsx, type ClassValue } from 'clsx';
import posthog from "posthog-js";
import { twMerge } from 'tailwind-merge';
import type { RelationshipType, StageType } from "@/lib/supabase/types";

interface LocalTimeArgs {
  date?: Date;
  timezone?: string;
  options?: Partial<Intl.DateTimeFormatOptions>;
}

export const formatLocalTime = (args: LocalTimeArgs): string => {
  const {
    date = new Date(),
    timezone = 'America/New_York',
    options = {}
  } = args;

  try {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      ...options,
      timeZone: timezone,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      console.warn(`Formatting failed: ${error.message}`);
      posthog.captureException(error, {
        args
      });
    }

    return "";
  }
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// =============================================================================
// CONVERSION PERCENTAGE CALCULATION
// =============================================================================

/**
 * Base conversion percentages for each pipeline stage.
 * These represent the likelihood of closing a deal at each stage.
 */
export const STAGE_BASE_VALUES: Record<StageType, number> = {
  'setup-call': 20,
  'discovery': 40,
  'demo': 60,
  'pricing': 80,
  'secured': 100,
  'did-not-close': 0,
}

/**
 * Multipliers based on relationship strength with the lead.
 * Stronger relationships increase conversion probability.
 */
export const RELATIONSHIP_MULTIPLIERS: Record<RelationshipType, number> = {
  'know-well': 1.2,
  'talked-once': 1.0,
  'dont-know': 0.8,
}

/**
 * Calculate the conversion percentage for a lead based on their stage and relationship.
 *
 * Formula: Base Value × Relationship Multiplier
 *
 * Special cases:
 * - "secured" always returns 100% (deal closed)
 * - "did-not-close" always returns 0% (deal lost)
 *
 * Examples:
 * - Pricing Call + Know them well = 96% (80 × 1.2)
 * - Demo + Know them well = 72% (60 × 1.2)
 * - Discovery + Talked once = 40% (40 × 1.0)
 * - Set Up Call + Don't know them = 16% (20 × 0.8)
 */
export function calculateConversionPercentage(
  stage: StageType,
  relationship: RelationshipType
): number {
  // Special cases: terminal states ignore relationship multiplier
  if (stage === 'secured') return 100
  if (stage === 'did-not-close') return 0

  const baseValue = STAGE_BASE_VALUES[stage]
  const multiplier = RELATIONSHIP_MULTIPLIERS[relationship]

  return Math.round(baseValue * multiplier)
}

