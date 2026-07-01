"""Black-Scholes-Merton pricing utilities for a Streamlit dashboard."""

import math


def norm_cdf(x: float) -> float:
    """Standard normal cumulative distribution function."""
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))


def norm_pdf(x: float) -> float:
    """Standard normal probability density function."""
    return math.exp(-0.5 * x * x) / math.sqrt(2.0 * math.pi)


def d1_d2(spot: float, strike: float, time: float, rate: float, vol: float) -> tuple[float, float]:
    if time <= 0 or vol <= 0:
        raise ValueError("time and volatility must be positive")
    sqrt_t = math.sqrt(time)
    d1 = (math.log(spot / strike) + (rate + 0.5 * vol * vol) * time) / (vol * sqrt_t)
    d2 = d1 - vol * sqrt_t
    return d1, d2


def option_price(
    spot: float,
    strike: float,
    time: float,
    rate: float,
    vol: float,
    option_type: str = "call",
) -> float:
    """European option price under Black-Scholes-Merton, with no dividends."""
    if time <= 0:
        return max(spot - strike, 0.0) if option_type == "call" else max(strike - spot, 0.0)

    d1, d2 = d1_d2(spot, strike, time, rate, vol)
    discount = math.exp(-rate * time)
    if option_type == "call":
        return spot * norm_cdf(d1) - strike * discount * norm_cdf(d2)
    if option_type == "put":
        return strike * discount * norm_cdf(-d2) - spot * norm_cdf(-d1)
    raise ValueError("option_type must be 'call' or 'put'")


def greeks(
    spot: float,
    strike: float,
    time: float,
    rate: float,
    vol: float,
    option_type: str = "call",
) -> dict[str, float]:
    """Return Delta, Gamma, Theta/day, Vega/1% IV, and Rho/1% rate."""
    if time <= 0:
        return {"delta": 0.0, "gamma": 0.0, "theta": 0.0, "vega": 0.0, "rho": 0.0}

    d1, d2 = d1_d2(spot, strike, time, rate, vol)
    sqrt_t = math.sqrt(time)
    discount = math.exp(-rate * time)
    pdf_d1 = norm_pdf(d1)

    delta = norm_cdf(d1) if option_type == "call" else norm_cdf(d1) - 1.0
    gamma = pdf_d1 / (spot * vol * sqrt_t)
    theta_base = -(spot * pdf_d1 * vol) / (2.0 * sqrt_t)
    if option_type == "call":
        theta = (theta_base - rate * strike * discount * norm_cdf(d2)) / 365.0
        rho = strike * time * discount * norm_cdf(d2) / 100.0
    else:
        theta = (theta_base + rate * strike * discount * norm_cdf(-d2)) / 365.0
        rho = -strike * time * discount * norm_cdf(-d2) / 100.0
    vega = spot * pdf_d1 * sqrt_t / 100.0

    return {"delta": delta, "gamma": gamma, "theta": theta, "vega": vega, "rho": rho}


def payoff_table(
    spot: float,
    strike: float,
    premium: float,
    option_type: str = "call",
    points: int = 120,
) -> list[dict[str, float]]:
    """Generate expiration P&L values across a spot-price range."""
    low = max(spot * 0.55, 1.0)
    high = spot * 1.45
    rows = []
    for i in range(points):
        terminal_spot = low + (high - low) * i / (points - 1)
        gross = max(terminal_spot - strike, 0.0) if option_type == "call" else max(strike - terminal_spot, 0.0)
        rows.append({"spot": terminal_spot, "pnl": gross - premium})
    return rows

