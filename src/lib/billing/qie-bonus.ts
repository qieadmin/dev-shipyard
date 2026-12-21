// Extra AI build credit when a top-up is paid in QIE coins.
// $10 in QIE at the default 20% bonus becomes $12 of credit.

export const DEFAULT_QIE_TOPUP_BONUS_PERCENT = 20;

export function qieBonusCreditUsd(paidUsd: number, bonusPercent: number): number {
  const paid = Number(paidUsd) || 0;
  const bonus = Number(bonusPercent) || 0;
  return Math.round(paid * (1 + bonus / 100) * 100) / 100;
}
