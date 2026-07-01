import { describe, it, expect } from "vitest";
import { bsPrice, bsGreeks, putCallParity } from "../src/bsm.js";

const S = 100, K = 100, T = 0.5, r = 0.045, sig = 0.25;

describe("BSM Pricing", () => {
  it("ATM call price is in reasonable range", () => {
    const c = bsPrice(S, K, T, r, sig, "call");
    expect(c).toBeGreaterThan(6.0);
    expect(c).toBeLessThan(8.5);
  });

  it("put-call parity holds", () => {
    const { lhs, rhs } = putCallParity(S, K, T, r, sig);
    expect(Math.abs(lhs - rhs)).toBeLessThan(1e-8);
  });

  it("deep ITM call is worth more than corresponding put", () => {
    const c = bsPrice(S, 70, T, r, sig, "call");
    const p = bsPrice(S, 70, T, r, sig, "put");
    expect(c).toBeGreaterThan(p);
  });
});

describe("Greeks", () => {
  it("call delta is between 0 and 1", () => {
    const { delta } = bsGreeks(S, K, T, r, sig, "call");
    expect(delta).toBeGreaterThan(0);
    expect(delta).toBeLessThan(1);
  });

  it("gamma peaks ATM vs deep OTM", () => {
    const atm = bsGreeks(S, 100, T, r, sig, "call").gamma;
    const otm = bsGreeks(S, 150, T, r, sig, "call").gamma;
    expect(atm).toBeGreaterThan(otm);
  });

  it("theta is negative for long call", () => {
    const { theta } = bsGreeks(S, K, T, r, sig, "call");
    expect(theta).toBeLessThan(0);
  });

  it("vega is positive", () => {
    const { vega } = bsGreeks(S, K, T, r, sig, "call");
    expect(vega).toBeGreaterThan(0);
  });

  it("call delta minus put delta equals 1", () => {
    const dc = bsGreeks(S, K, T, r, sig, "call").delta;
    const dp = bsGreeks(S, K, T, r, sig, "put").delta;
    expect(Math.abs(dc - dp - 1)).toBeLessThan(1e-8);
  });
});
