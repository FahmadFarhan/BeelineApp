/**
 * Fare Fairness Calculator
 * Formula: Individual contribution = (Base fare + Optional fare buffer) / Number of passengers
 * Default illustrative total auto fare = 120
 */
function calculateFareSplit(baseFare, passengerCount, fareBuffer = 0) {
  const base = Number(baseFare) || 120;
  const buffer = Math.max(0, Number(fareBuffer) || 0);
  const total = base + buffer;
  const count = Math.max(1, Math.min(4, Number(passengerCount) || 1));
  const perPerson = Math.round(total / count);
  const soloFare = total;
  const individualSaving = Math.max(0, soloFare - perPerson);

  // Generates breakdown table for 2, 3, 4 passengers
  const breakdown = [2, 3, 4].map(n => ({
    passengers: n,
    perPerson: Math.round(total / n),
    savings: Math.max(0, soloFare - Math.round(total / n))
  }));

  return {
    baseFare: base,
    fareBuffer: buffer,
    totalFare: total,
    passengerCount: count,
    estimatedFarePerPerson: perPerson,
    estimatedSaving: individualSaving,
    breakdown,
    disclaimer: 'Actual auto meter/fixed fare must be negotiated and confirmed directly with the auto driver offline.'
  };
}

module.exports = {
  calculateFareSplit
};
