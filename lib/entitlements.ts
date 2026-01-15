// Entitlements and plan limits

export interface PlanLimits {
  genBudget: number
  editBudget: number
  hasWatermark: boolean
  canViewHistory: boolean
  canPeerReview: boolean
}

export const FREE_LIMITS: PlanLimits = {
  genBudget: 3,
  editBudget: 5,
  hasWatermark: true,
  canViewHistory: false,
  canPeerReview: true,
}

export const PRO_LIMITS: PlanLimits = {
  genBudget: 10,
  editBudget: 20,
  hasWatermark: false,
  canViewHistory: true,
  canPeerReview: true,
}

export const ANONYMOUS_LIMITS: PlanLimits = {
  genBudget: 2,
  editBudget: 3,
  hasWatermark: true,
  canViewHistory: false,
  canPeerReview: false,
}

export function getPlanLimits(isPro: boolean, isAnonymous: boolean = false): PlanLimits {
  if (isAnonymous) {
    return ANONYMOUS_LIMITS
  }
  return isPro ? PRO_LIMITS : FREE_LIMITS
}

export function getPlanName(isPro: boolean, isAnonymous: boolean = false): string {
  if (isAnonymous) {
    return 'Anonymous'
  }
  return isPro ? 'Pro' : 'Free'
}
