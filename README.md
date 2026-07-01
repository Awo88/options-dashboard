# Options Pricing Dashboard - Python Streamlit

I built this dashboard in Python to make the Black-Scholes-Merton option model interactive without using JavaScript or Java as the project language.

The app prices European call and put options, calculates all five Greeks, shows risk-neutral probability through the `d1` and `d2` normal curve, and plots expiration P&L with spot, strike, and breakeven reference lines.

## What it does

- Prices European calls and puts with Black-Scholes-Merton
- Calculates Delta, Gamma, Theta, Vega, and Rho
- Shows moneyness, breakeven, intrinsic value, and time value
- Visualizes `P(ITM)` using the standard normal distribution
- Plots option P&L at expiration

## Stack

- Python
- Streamlit
- pandas
- matplotlib
- pytest

## Run locally

```bash
pip install -r requirements.txt
streamlit run app.py
```

Tests:

```bash
pytest tests -q
```

## Limitations

This dashboard prices European options only. It does not model early exercise, dividends, transaction costs, bid-ask spreads, stochastic volatility, or changing interest rates.

## Related project

The more complete Python research project is here:

https://github.com/Awo88/options-pricing-analysis
