// An icon whose sidecar sets "uniformWeights": true is drawn once and deliberately looks the same at every weight
// (minus, menu, ...). This returns the weights whose artwork differs from regular, which must be none for such an icon.
export const differingWeights = (weights) => {
  const regular = JSON.stringify(weights.regular?.nodes);
  return Object.entries(weights).filter(([, w]) => JSON.stringify(w.nodes) !== regular).map(([name]) => name);
};
