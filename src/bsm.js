export function erf(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const p = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return (x >= 0 ? 1 : -1) * (1 - p * Math.exp(-x * x));
}

export const N = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
export const n = (x) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);

export function bsPrice(S, K, T, r, sigma, type) {
  if (T <= 0 || sigma <= 0) {
    return type === "call" ? Math.max(S - K, 0) : Math.max(K - S, 0);
  }
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  if (type === "call") return Math.max(S * N(d1) - K * Math.exp(-r * T) * N(d2), 0);
  return Math.max(K * Math.exp(-r * T) * N(-d2) - S * N(-d1), 0);
}

export function bsGreeks(S, K, T, r, sigma, type) {
  if (T <= 0 || sigma <= 0) return { delta: 0, gamma: 0, theta: 0, vega: 0, rho: 0 };
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  const eRT = Math.exp(-r * T);
  const pdf1 = n(d1);

  return {
    delta: type === "call" ? N(d1) : N(d1) - 1,
    gamma: pdf1 / (S * sigma * sqrtT),
    theta: type === "call"
      ? (-(S * pdf1 * sigma) / (2 * sqrtT) - r * K * eRT * N(d2)) / 365
      : (-(S * pdf1 * sigma) / (2 * sqrtT) + r * K * eRT * N(-d2)) / 365,
    vega:  (S * pdf1 * sqrtT) / 100,
    rho:   type === "call" ? (K * T * eRT * N(d2)) / 100 : (-K * T * eRT * N(-d2)) / 100,
  };
}

export function putCallParity(S, K, T, r, sigma) {
  const call = bsPrice(S, K, T, r, sigma, "call");
  const put  = bsPrice(S, K, T, r, sigma, "put");
  return { call, put, lhs: call - put, rhs: S - K * Math.exp(-r * T) };
}
