# Options Pricing Dashboard: Black-Scholes, Greeks & Payoff Analysis

I built this to actually understand how option prices behave in response to
changes in strike, volatility, time to expiration, and interest rates. I'd
been looking at options chains on Robinhood and wanted to see the math behind
the numbers - not just read about it.

Live demo: https://awo88.github.io/options-dashboard/

## What it does

- Prices European call and put options using Black-Scholes-Merton
- Updates the theoretical price in real time as you adjust parameters
- Calculates all five Greeks and shows risk-neutral probability with a live d1/d2 bell curve
- Shows moneyness (ITM / ATM / OTM), breakeven, intrinsic value, and time value
- Plots the P&L at expiration with reference lines for spot, strike, and breakeven

## Parameters

| Parameter | Default | Range |
|-----------|---------|-------|
| Spot price (S) | $150 | $50 - $300 |
| Strike price (K) | $155 | $50 - $300 |
| Time to expiry (T) | 91 days | 1 - 730 days |
| Risk-free rate (r) | 5.0% | 0 - 15% |
| Volatility (sigma) | 22% | 5 - 150% |

## Stack

- React 18 + Vite
- Recharts for the payoff chart plus a custom SVG bell curve
- All BSM math implemented from scratch in JavaScript - no external finance library
- Vitest for unit tests
- Deployed via GitHub Actions to GitHub Pages

## Run locally

git clone https://github.com/Awo88/options-dashboard.git
cd options-dashboard
npm install
npm run dev

Tests: npm test

## What I noticed

Gamma peaks right at the money and drops off sharply in both directions -
which makes sense because that's where small moves in the underlying have
the biggest impact on delta. Vega is also highest ATM but is more sensitive
to time remaining; longer-dated options have much higher vega than near-expiry
ones with the same strike.

The d1/d2 bell curve made the risk-neutral probability more intuitive than the formula alone.
A 22% vol ATM call with 30 days left loses roughly twice as much per day as
the same option with 90 days left, even though the total time value is lower.

## Limitations

This prices European options only - no early exercise. No dividends, no
stochastic volatility, no bid-ask spread. Black-Scholes assumes constant vol,
which is why real options chains show a volatility smile rather than a flat
surface. A future version could pull live IV from an options chain and overlay
it against the constant-vol assumption to show where the model breaks down.

## References

- Black, F. & Scholes, M. (1973). The Pricing of Options and Corporate Liabilities. Journal of Political Economy.
- Hull, J. (2022). Options, Futures, and Other Derivatives. (11th ed.) - Chapters 10-15
