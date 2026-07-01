from bsm import greeks, option_price


S, K, T, R, VOL = 100.0, 100.0, 0.5, 0.045, 0.25


def test_atm_call_price_range():
    assert 7.5 < option_price(S, K, T, R, VOL, "call") < 8.5


def test_put_call_parity():
    call = option_price(S, K, T, R, VOL, "call")
    put = option_price(S, K, T, R, VOL, "put")
    parity = S - K * 2.718281828459045 ** (-R * T)
    assert abs((call - put) - parity) < 1e-4


def test_greek_bounds():
    call = greeks(S, K, T, R, VOL, "call")
    put = greeks(S, K, T, R, VOL, "put")
    assert 0 < call["delta"] < 1
    assert -1 < put["delta"] < 0
    assert call["gamma"] > 0
    assert call["vega"] > 0
    assert abs(call["delta"] - put["delta"] - 1) < 1e-8

