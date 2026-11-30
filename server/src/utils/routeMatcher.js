/**
 * Route Matching Engine
 * Compares pickup location and destination.
 * Checks exact match and predefined compatible route segments.
 */
function normalize(str) {
  return (str || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '');
}

function matchRoutes(requestedPickup, requestedDestination, availableRoutes) {
  const normPickup = normalize(requestedPickup);
  const normDest = normalize(requestedDestination);

  const exactMatches = [];
  const compatibleMatches = [];

  for (const route of availableRoutes) {
    if (!route.isActive) continue;

    const rPickup = normalize(route.startingPoint);
    const rDest = normalize(route.destination);

    // Exact pickup and destination
    if (rPickup === normPickup && rDest === normDest) {
      exactMatches.push({ ...route, matchType: 'exact' });
    }
    // Compatible if either destination matches and pickup is nearby or on the same arterial corridor
    else if (rDest === normDest && (rPickup.includes(normPickup) || normPickup.includes(rPickup))) {
      compatibleMatches.push({ ...route, matchType: 'compatible_pickup' });
    }
    else if (rPickup === normPickup && (rDest.includes(normDest) || normDest.includes(rDest))) {
      compatibleMatches.push({ ...route, matchType: 'compatible_destination' });
    }
  }

  return {
    exactMatches,
    compatibleMatches,
    allMatched: [...exactMatches, ...compatibleMatches]
  };
}

module.exports = {
  matchRoutes
};
