import { useState, useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from "recharts";

// ── Fonts ────────────────────────────────────────────────────────────────────
const link = document.createElement("link");
link.rel = "stylesheet";
link.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap";
document.head.appendChild(link);

// ── Math ─────────────────────────────────────────────────────────────────────
function erf(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const p = t*(0.254829592+t*(-0.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))));
  return (x >= 0 ? 1 : -1) * (1 - p * Math.exp(-x * x));
}
const N  = x => 0.5 * (1 + erf(x / Math.SQRT2));
const Np = x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);

function bsm(S, K, T, r, sig, type) {
  if (T <= 0) return { price: Math.max(type === "call" ? S-K : K-S, 0), d1:0, d2:0 };
  const sqT = Math.sqrt(T);
  const d1 = (Math.log(S/K) + (r + 0.5*sig*sig)*T) / (sig*sqT);
  const d2 = d1 - sig*sqT;
  const disc = Math.exp(-r*T);
  const price = type === "call"
    ? Math.max(S*N(d1) - K*disc*N(d2), 0)
    : Math.max(K*disc*N(-d2) - S*N(-d1), 0);
  return { price, d1, d2 };
}

function calcGreeks(S, K, T, r, sig, type) {
  if (T <= 0) return { delta:0, gamma:0, theta:0, vega:0, rho:0 };
  const sqT = Math.sqrt(T);
  const d1 = (Math.log(S/K) + (r + 0.5*sig*sig)*T) / (sig*sqT);
  const d2 = d1 - sig*sqT;
  const disc = Math.exp(-r*T);
  const pdf1 = Np(d1);
  return {
    delta: type === "call" ? N(d1) : N(d1) - 1,
    gamma: pdf1 / (S * sig * sqT),
    theta: type === "call"
      ? (-(S*pdf1*sig)/(2*sqT) - r*K*disc*N(d2))  / 365
      : (-(S*pdf1*sig)/(2*sqT) + r*K*disc*N(-d2)) / 365,
    vega:  S * pdf1 * sqT / 100,
    rho:   type === "call" ? K*T*disc*N(d2)/100 : -K*T*disc*N(-d2)/100,
  };
}

function payoff(S, K, prem, type) {
  return Array.from({length: 120}, (_, i) => {
    const spot = S*0.55 + i*(S*0.90)/119;
    const gross = type === "call" ? Math.max(spot-K, 0) : Math.max(K-spot, 0);
    return { spot: +spot.toFixed(2), pnl: +(gross - prem).toFixed(3) };
  });
}

// ── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  bg:      "#FAFBFF",
  card:    "#FFFFFF",
  border:  "#DDE3F0",
  faint:   "#EEF1FA",
  ink:     "#08111E",
  muted:   "#5C6A84",
  dim:     "#A0AABF",
  accent:  "#0029FF",
  accentL: "#E6EAFF",
  pos:     "#006B44",
  posL:    "#E6F4EE",
  neg:     "#B81C1C",
  negL:    "#FBEAEA",
  amber:   "#92520A",
};
const serif = "'Playfair Display', Georgia, serif";
const sans  = "'Inter', system-ui, sans-serif";
const mono  = "'JetBrains Mono', monospace";

// ── Bell curve SVG (signature element) ───────────────────────────────────────
function BellCurve({ d1, d2, type, width = 260, height = 80 }) {
  const xMin = -3.8, xMax = 3.8;
  const toSvgX = x => ((x - xMin) / (xMax - xMin)) * width;
  const toSvgY = y => height - 6 - (y / 0.401) * (height - 12);

  const curvePts = Array.from({length: 200}, (_, i) => {
    const x = xMin + (i/199) * (xMax - xMin);
    return [toSvgX(x), toSvgY(Np(x))];
  });
  const curvePath = curvePts.map((p, i) => `${i===0?"M":"L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

  const shadeEnd = type === "call" ? Math.min(d2, xMax) : Math.max(-d2, xMin);
  const shadeStart = type === "call" ? xMin : xMax;
  const shadePts = [];
  const step = (shadeEnd - shadeStart) / 100;
  if (step !== 0) {
    for (let i = 0; i <= 100; i++) {
      const x = shadeStart + i * step;
      if (x >= xMin && x <= xMax) shadePts.push([toSvgX(x), toSvgY(Np(x))]);
    }
  }

  let shadePath = "";
  if (shadePts.length > 1) {
    shadePath = shadePts.map((p, i) => `${i===0?"M":"L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    shadePath += ` L${shadePts[shadePts.length-1][0].toFixed(1)},${toSvgY(0)} L${shadePts[0][0].toFixed(1)},${toSvgY(0)} Z`;
  }

  const d1x = toSvgX(Math.max(xMin, Math.min(xMax, d1)));
  const d2x = toSvgX(Math.max(xMin, Math.min(xMax, d2)));
  const baseline = toSvgY(0);

  const probITM = type === "call" ? N(d2) : N(-d2);

  return (
    <div>
      <svg width={width} height={height} style={{ display: "block" }}>
        {shadePath && <path d={shadePath} fill={C.accentL} opacity={0.8} />}
        <path d={curvePath} fill="none" stroke={C.border} strokeWidth={1.5} />
        {d2 > xMin && d2 < xMax && (
          <line x1={d2x} y1={toSvgY(Np(d2))} x2={d2x} y2={baseline} stroke={C.accent} strokeWidth={1.5} strokeDasharray="3 2" />
        )}
        {d1 > xMin && d1 < xMax && (
          <line x1={d1x} y1={toSvgY(Np(d1))} x2={d1x} y2={baseline} stroke={C.muted} strokeWidth={1} strokeDasharray="3 2" />
        )}
        {d2 > xMin && d2 < xMax && (
          <text x={d2x + 3} y={18} fill={C.accent} fontSize={9} fontFamily={mono} fontWeight={600}>d2</text>
        )}
        {d1 > xMin && d1 < xMax && d1 !== d2 && (
          <text x={d1x + 3} y={30} fill={C.muted} fontSize={9} fontFamily={mono}>d1</text>
        )}
      </svg>
      <div style={{ fontFamily: mono, fontSize: 11, color: C.muted, marginTop: 6, display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ display: "inline-block", width: 10, height: 10, background: C.accentL, border: `1px solid ${C.accent}`, borderRadius: 2 }} />
        <span>P(ITM) = N(d2) = <span style={{ color: C.accent, fontWeight: 600 }}>{(probITM*100).toFixed(1)}%</span></span>
      </div>
    </div>
  );
}

// ── Slider ────────────────────────────────────────────────────────────────────
function Slider({ label, value, min, max, step, onChange, fmt }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontFamily: sans, fontSize: 11, fontWeight: 600, color: C.muted, letterSpacing: "0.04em", textTransform: "uppercase" }}>{label}</span>
        <span style={{ fontFamily: mono, fontSize: 12, fontWeight: 600, color: C.ink }}>{fmt ? fmt(value) : value}</span>
      </div>
      <div style={{ position: "relative", height: 4, background: C.faint, borderRadius: 2 }}>
        <div style={{ position: "absolute", left: 0, width: `${pct}%`, height: "100%", background: C.accent, borderRadius: 2, opacity: 0.7 }} />
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)}
          style={{ position: "absolute", width: "100%", height: "100%", opacity: 0, cursor: "pointer", margin: 0 }} />
      </div>
    </div>
  );
}

// ── Greek cell ────────────────────────────────────────────────────────────────
function GreekCell({ symbol, name, value, unit, color }) {
  return (
    <div style={{ padding: "14px 0", borderBottom: `1px solid ${C.border}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div>
          <span style={{ fontFamily: serif, fontSize: 15, color: C.ink, marginRight: 6 }}>{symbol}</span>
          <span style={{ fontFamily: sans, fontSize: 11, color: C.muted, fontWeight: 500 }}>{name}</span>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 600, color: color || C.ink }}>
            {value >= 0 ? "" : "-"}{Math.abs(value).toFixed(4)}
          </div>
          <div style={{ fontFamily: sans, fontSize: 10, color: C.dim, marginTop: 1 }}>{unit}</div>
        </div>
      </div>
    </div>
  );
}

// ── Tooltip ───────────────────────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const v = payload[0]?.value ?? 0;
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 12px", fontFamily: mono, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
      <div style={{ color: C.muted, fontSize: 10, marginBottom: 3 }}>Spot ${(+label).toFixed(2)}</div>
      <div style={{ color: v >= 0 ? C.pos : C.neg, fontSize: 14, fontWeight: 600 }}>{v >= 0 ? "+" : ""}{v.toFixed(2)}</div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [S, setS]     = useState(150);
  const [K, setK]     = useState(155);
  const [T, setT]     = useState(0.25);
  const [r, setR]     = useState(0.05);
  const [sig, setSig] = useState(0.22);
  const [type, setType] = useState("call");

  const { price, d1, d2 } = useMemo(() => bsm(S, K, T, r, sig, type), [S,K,T,r,sig,type]);
  const { delta, gamma, theta, vega, rho } = useMemo(() => calcGreeks(S,K,T,r,sig,type), [S,K,T,r,sig,type]);
  const series = useMemo(() => payoff(S, K, price, type), [S,K,price,type]);

  const intrinsic = Math.max(type==="call" ? S-K : K-S, 0);
  const timeVal   = Math.max(price - intrinsic, 0);
  const breakeven = type==="call" ? K+price : K-price;
  const itm = type==="call" ? S > K : S < K;
  const mLabel = S===K ? "At the money" : itm ? "In the money" : "Out of the money";
  const mColor = S===K ? C.amber : itm ? C.pos : C.neg;
  const mBg    = S===K ? "#FDF6EC" : itm ? C.posL : C.negL;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: sans, color: C.ink }}>
      <div style={{ borderBottom: `1px solid ${C.border}`, padding: "0 28px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 52, background: C.card }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: C.accent }} />
          <span style={{ fontFamily: mono, fontSize: 11, color: C.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>
            European Options - Black-Scholes-Merton
          </span>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["call", "put"].map(t => (
            <button key={t} onClick={() => setType(t)} style={{
              padding: "5px 18px", borderRadius: 4, cursor: "pointer",
              fontFamily: sans, fontSize: 12, fontWeight: 600,
              textTransform: "uppercase", letterSpacing: "0.05em",
              border: type===t ? "none" : `1px solid ${C.border}`,
              background: type===t ? C.ink : "transparent",
              color: type===t ? "#fff" : C.muted,
              transition: "all 0.15s",
            }}>{t}</button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", minHeight: "calc(100vh - 52px)" }}>

        <div style={{ width: 260, borderRight: `1px solid ${C.border}`, background: C.card, padding: "24px 22px", flexShrink: 0 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: C.dim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 20 }}>Parameters</div>

          <Slider label="Spot (S)"     value={S}   min={50}   max={300}  step={0.5}   onChange={setS}   fmt={v=>`$${v.toFixed(0)}`} />
          <Slider label="Strike (K)"   value={K}   min={50}   max={300}  step={0.5}   onChange={setK}   fmt={v=>`$${v.toFixed(0)}`} />
          <Slider label="Expiry"       value={T}   min={0.01} max={2}    step={0.01}  onChange={setT}   fmt={v=>`${(v*365).toFixed(0)} days`} />
          <Slider label="Volatility" value={sig} min={0.05} max={1.5}  step={0.01}  onChange={setSig} fmt={v=>`${(v*100).toFixed(0)}%`} />
          <Slider label="Risk-free r"  value={r}   min={0}    max={0.15} step={0.001} onChange={setR}   fmt={v=>`${(v*100).toFixed(1)}%`} />

          <div style={{ marginTop: 28, paddingTop: 20, borderTop: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: C.dim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>Summary</div>

            <div style={{ display: "inline-flex", alignItems: "center", padding: "4px 10px", borderRadius: 20, background: mBg, marginBottom: 16 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: mColor, marginRight: 6 }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: mColor }}>{mLabel}</span>
            </div>

            {[
              ["Breakeven", `$${breakeven.toFixed(2)}`],
              ["Intrinsic", `$${intrinsic.toFixed(4)}`],
              ["Time value", `$${timeVal.toFixed(4)}`],
              ["S / K", `${(S/K).toFixed(3)}`],
            ].map(([lbl, val]) => (
              <div key={lbl} style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 12 }}>
                <span style={{ color: C.muted }}>{lbl}</span>
                <span style={{ fontFamily: mono, fontWeight: 600, color: C.ink }}>{val}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, padding: "28px 28px 28px 24px", overflowY: "auto" }}>

          <div style={{ display: "flex", gap: 20, marginBottom: 24, flexWrap: "wrap" }}>

            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "24px 28px", flex: "0 0 auto" }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: C.dim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>
                {type === "call" ? "Call" : "Put"} Price
              </div>
              <div style={{ fontFamily: serif, fontSize: 52, color: C.ink, lineHeight: 1, marginBottom: 4 }}>
                ${price.toFixed(4)}
              </div>
              <div style={{ fontFamily: mono, fontSize: 11, color: C.muted }}>
                vol = {(sig*100).toFixed(0)}%  r = {(r*100).toFixed(1)}%  T = {(T*365).toFixed(0)}d
              </div>
            </div>

            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "20px 24px", flex: 1, minWidth: 260 }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: C.dim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>
                Risk-neutral probability - N(d2)
              </div>
              <BellCurve d1={d1} d2={d2} type={type} width={260} height={78} />
              <div style={{ marginTop: 12, display: "flex", gap: 20, fontFamily: mono, fontSize: 11, color: C.muted }}>
                <span>d1 = <span style={{ color: C.muted, fontWeight: 600 }}>{d1.toFixed(3)}</span></span>
                <span>d2 = <span style={{ color: C.accent, fontWeight: 600 }}>{d2.toFixed(3)}</span></span>
              </div>
            </div>
          </div>

          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "20px 24px", marginBottom: 24 }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: C.dim, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>Greeks</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0 32px" }}>
              <GreekCell symbol="D" name="Delta"  value={delta} unit="per $1 move"       color={delta >= 0 ? C.pos : C.neg} />
              <GreekCell symbol="G" name="Gamma"  value={gamma} unit="Delta per $1 move" color={C.ink} />
              <GreekCell symbol="TH" name="Theta"  value={theta} unit="per calendar day"  color={C.neg} />
              <GreekCell symbol="V" name="Vega"   value={vega}  unit="per 1% IV change"  color={C.ink} />
              <GreekCell symbol="RH" name="Rho"    value={rho}   unit="per 1% rate change" color={C.ink} />
            </div>
          </div>

          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "20px 24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20, flexWrap: "wrap", gap: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: C.dim, letterSpacing: "0.12em", textTransform: "uppercase" }}>P&L at Expiration</div>
              <div style={{ display: "flex", gap: 18, fontFamily: mono, fontSize: 10, color: C.muted }}>
                <span>Spot <span style={{ color: C.ink }}>${S}</span></span>
                <span>Strike <span style={{ color: C.ink }}>${K}</span></span>
                <span>Breakeven <span style={{ color: C.pos }}>${breakeven.toFixed(2)}</span></span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={series} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="posGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor={C.pos} stopOpacity={0.12} />
                    <stop offset="100%" stopColor={C.pos} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="negGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor={C.neg} stopOpacity={0} />
                    <stop offset="100%" stopColor={C.neg} stopOpacity={0.08} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="spot" tick={{ fill: C.muted, fontSize: 10, fontFamily: mono }} tickFormatter={v=>`$${v}`} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fill: C.muted, fontSize: 10, fontFamily: mono }} tickFormatter={v=>`${v>=0?"+":""}${v}`} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} />
                <ReferenceLine y={0}        stroke={C.border} strokeWidth={1.5} />
                <ReferenceLine x={S}        stroke={C.dim}    strokeDasharray="4 3" strokeWidth={1} />
                <ReferenceLine x={K}        stroke={C.muted}  strokeDasharray="4 3" strokeWidth={1} />
                <ReferenceLine x={breakeven} stroke={C.pos}   strokeDasharray="4 3" strokeWidth={1.5} />
                <Area type="monotone" dataKey="pnl"
                  stroke={C.accent} strokeWidth={2}
                  fill="url(#posGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: C.accent, stroke: C.card, strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div style={{ marginTop: 20, display: "flex", justifyContent: "space-between", fontFamily: mono, fontSize: 10, color: C.dim, flexWrap: "wrap", gap: 6 }}>
            <span>Black & Scholes (1973) - European options - No dividends</span>
            <span>github.com/Awo88</span>
          </div>
        </div>
      </div>
    </div>
  );
}
