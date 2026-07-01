"""Streamlit dashboard for Black-Scholes option pricing."""

import math

import matplotlib.pyplot as plt
import pandas as pd
import streamlit as st

from bsm import d1_d2, greeks, norm_cdf, norm_pdf, option_price, payoff_table


st.set_page_config(page_title="Options Pricing Dashboard", layout="wide")

st.markdown(
    """
    <style>
    .block-container {padding-top: 2rem; padding-bottom: 2rem;}
    h1, h2, h3 {letter-spacing: 0;}
    div[data-testid="stMetricValue"] {font-family: Georgia, serif;}
    </style>
    """,
    unsafe_allow_html=True,
)

st.title("Options Pricing Dashboard")
st.caption("Python Streamlit dashboard using Black-Scholes-Merton pricing, Greeks, and payoff analysis.")

with st.sidebar:
    st.header("Parameters")
    option_type = st.segmented_control("Option type", ["call", "put"], default="call")
    spot = st.slider("Spot price", 50.0, 300.0, 150.0, 0.5)
    strike = st.slider("Strike price", 50.0, 300.0, 155.0, 0.5)
    days = st.slider("Days to expiration", 1, 730, 91)
    vol_pct = st.slider("Volatility", 5.0, 150.0, 22.0, 1.0)
    rate_pct = st.slider("Risk-free rate", 0.0, 15.0, 5.0, 0.1)

time = days / 365.0
vol = vol_pct / 100.0
rate = rate_pct / 100.0
price = option_price(spot, strike, time, rate, vol, option_type)
g = greeks(spot, strike, time, rate, vol, option_type)
d1, d2 = d1_d2(spot, strike, time, rate, vol)
intrinsic = max(spot - strike, 0.0) if option_type == "call" else max(strike - spot, 0.0)
time_value = max(price - intrinsic, 0.0)
breakeven = strike + price if option_type == "call" else strike - price
itm = spot > strike if option_type == "call" else spot < strike
moneyness = "ATM" if abs(spot - strike) / strike < 0.005 else ("ITM" if itm else "OTM")
prob_itm = norm_cdf(d2) if option_type == "call" else norm_cdf(-d2)

top = st.columns([1.1, 1, 1, 1])
top[0].metric(f"{option_type.title()} price", f"${price:,.4f}")
top[1].metric("Moneyness", moneyness)
top[2].metric("Breakeven", f"${breakeven:,.2f}")
top[3].metric("P(ITM)", f"{prob_itm * 100:.1f}%")

st.divider()

left, right = st.columns([1, 1])

with left:
    st.subheader("Greeks")
    greek_df = pd.DataFrame(
        [
            ["Delta", g["delta"], "change per $1 move in underlying"],
            ["Gamma", g["gamma"], "change in Delta per $1 move"],
            ["Theta", g["theta"], "change per calendar day"],
            ["Vega", g["vega"], "change per 1 percentage point IV"],
            ["Rho", g["rho"], "change per 1 percentage point rate"],
        ],
        columns=["Greek", "Value", "Unit"],
    )
    st.dataframe(greek_df, hide_index=True, use_container_width=True)

    st.subheader("Contract summary")
    summary_df = pd.DataFrame(
        [
            ["Intrinsic value", f"${intrinsic:,.4f}"],
            ["Time value", f"${time_value:,.4f}"],
            ["S / K", f"{spot / strike:.3f}"],
            ["d1", f"{d1:.4f}"],
            ["d2", f"{d2:.4f}"],
        ],
        columns=["Measure", "Value"],
    )
    st.dataframe(summary_df, hide_index=True, use_container_width=True)

with right:
    st.subheader("Risk-neutral probability")
    xs = [x / 50 for x in range(-190, 191)]
    ys = [norm_pdf(x) for x in xs]
    fig, ax = plt.subplots(figsize=(7, 3.4))
    ax.plot(xs, ys, color="#08111E", linewidth=2)
    shade_x = [x for x in xs if (x <= d2 if option_type == "call" else x >= -d2)]
    shade_y = [norm_pdf(x) for x in shade_x]
    ax.fill_between(shade_x, shade_y, color="#0029FF", alpha=0.18)
    ax.axvline(d1, color="#5C6A84", linestyle="--", linewidth=1, label="d1")
    ax.axvline(d2, color="#0029FF", linestyle="--", linewidth=1.5, label="d2")
    ax.set_xlabel("Standard normal value")
    ax.set_ylabel("Density")
    ax.set_title(f"P(ITM) = {prob_itm * 100:.1f}%")
    ax.spines[["top", "right"]].set_visible(False)
    ax.legend()
    st.pyplot(fig, use_container_width=True)

st.subheader("P&L at expiration")
payoff = pd.DataFrame(payoff_table(spot, strike, price, option_type))
fig2, ax2 = plt.subplots(figsize=(10, 4))
ax2.plot(payoff["spot"], payoff["pnl"], color="#0029FF", linewidth=2)
ax2.axhline(0, color="#A0AABF", linewidth=1)
ax2.axvline(spot, color="#5C6A84", linestyle="--", linewidth=1, label="Current spot")
ax2.axvline(strike, color="#92520A", linestyle="--", linewidth=1, label="Strike")
ax2.axvline(breakeven, color="#006B44", linestyle="--", linewidth=1.5, label="Breakeven")
ax2.fill_between(payoff["spot"], payoff["pnl"], 0, where=payoff["pnl"] >= 0, color="#006B44", alpha=0.12)
ax2.fill_between(payoff["spot"], payoff["pnl"], 0, where=payoff["pnl"] < 0, color="#B81C1C", alpha=0.10)
ax2.set_xlabel("Terminal spot price")
ax2.set_ylabel("Profit / loss")
ax2.spines[["top", "right"]].set_visible(False)
ax2.legend()
st.pyplot(fig2, use_container_width=True)

st.caption("Black-Scholes-Merton assumes European exercise, no dividends, constant volatility, and constant risk-free rates.")

