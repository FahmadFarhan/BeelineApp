/**
 * Karma Points Calculator & Safeguard Rules
 * Initial score: 5.0
 * Range: 0.0 to 5.0
 */

const KARMA_RULES = {
  INITIAL: 5.0,
  RIDE_COMPLETED: 0.2,
  ON_TIME: 0.1,
  NO_SHOW: -0.5,
  LAST_MINUTE_CANCEL: -0.3,
  RESTRICTION_HOURS: 24
};

function calculateNewKarma(currentScore, delta) {
  const current = typeof currentScore === 'number' ? currentScore : KARMA_RULES.INITIAL;
  const newScore = Math.max(0, Math.min(5.0, Number((current + delta).toFixed(1))));
  
  let restrictionUntil = null;
  if (newScore <= 0) {
    const d = new Date();
    d.setHours(d.getHours() + KARMA_RULES.RESTRICTION_HOURS);
    restrictionUntil = d.toISOString();
  }

  return {
    newScore,
    delta,
    restrictionUntil,
    isRestricted: newScore <= 0
  };
}

module.exports = {
  KARMA_RULES,
  calculateNewKarma
};
