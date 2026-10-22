import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetTariffStudio, getGetTariffStudioQueryKey, useSaveTariffSettings, usePreviewTariff, useCreateTariffRun, useSelectTariffRun,
  getGetModulePlanQueryKey, getGetPlanQueryKey, type TariffStudio as Studio, type TariffStudioRunsItem,
} from "@workspace/api-client-react";
import { calculate, blankIntervention, type TariffInputs, type Result, type Annual, type YearInput, type Intervention, type Schedule, type Evidence, type N } from "@workspace/tariff-engine";
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ReferenceLine } from "recharts";
import { AlertTriangle, CheckCircle2, Eye, History, Lock, Play, Plus, Save, Trash2, X, ArrowRight, ShieldCheck } from "lucide-react";
import { Card, ErrorState, Pill, Btn, inputCls } from "@/components/kit";
import { errMsg, fmtDateTime, useMe } from "@/lib/app";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/* ---------------- boundary casts & helpers ---------------- */
const asInputs = (v: unknown): TariffInputs | null => {
  const x = v as Partial<TariffInputs> | null;
  return x && typeof x === "object" && Array.isArray(x.years) && x.interventions ? (x as TariffInputs) : null;
};
const asResult = (v: unknown): Result | null => {
  const x = v as Partial<Result> | null;
  return x && typeof x === "object" && Array.isArray(x.without) && Array.isArray(x.with) ? (x as Result) : null;
};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const known = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const nf = (d = 0) => new Intl.NumberFormat("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
export const fmt = (v: N | undefined, d = 0) => (known(v) ? nf(d).format(v) : "Not available");
export const pct = (v: N | undefined, d = 1) => (known(v) ? `${nf(d).format(v * 100)}%` : "Not available");
const short = (v: number) => Math.abs(v) >= 1e9 ? `${nf(1).format(v / 1e9)}B` : Math.abs(v) >= 1e6 ? `${nf(1).format(v / 1e6)}M` : Math.abs(v) >= 1e3 ? `${nf(0).format(v / 1e3)}K` : nf(2).format(v);
const SCEN_ORDER = ["SC-CONSERVATIVE", "SC-BASE", "SC-AMBITIOUS"];
const C = { navy: "#323D4F", teal: "#127A80", cyan: "#61A9BD", orange: "#E98E2E", yellow: "#CED14E", blue: "#1F74AD", grey: "#979797" };

function runPreview(x: TariffInputs | null): { result: Result | null; error: string | null } {
  if (!x) return { result: null, error: "No simulation inputs are stored for this scenario yet." };
  try { return { result: calculate(x), error: null }; } catch (e) { return { result: null, error: e instanceof Error ? e.message : String(e) }; }
}

function useInvalidate(planId: string) {
  const qc = useQueryClient();
  return (res?: Studio) => {
    if (res) qc.setQueryData(getGetTariffStudioQueryKey(planId), res);
    qc.invalidateQueries({ queryKey: getGetTariffStudioQueryKey(planId) });
    qc.invalidateQueries({ queryKey: getGetModulePlanQueryKey(planId) });
    qc.invalidateQueries({ queryKey: getGetPlanQueryKey(planId) });
  };
}

/* ---------------- small inputs ---------------- */
function NumIn({ value, onChange, percent, disabled, className, label, step, allowNull = true }: { value: N; onChange: (v: N) => void; percent?: boolean; disabled?: boolean; className?: string; label?: string; step?: number; allowNull?: boolean }) {
  const toText = (v: N) => (v === null ? "" : String(percent ? +(v * 100).toFixed(6) : v));
  const [t, setT] = useState(toText(value));
  const last = useRef(value);
  useEffect(() => { if (value !== last.current) { last.current = value; setT(toText(value)); } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={cn("relative", className)}>
      <input aria-label={label} inputMode="decimal" disabled={disabled} value={t} step={step} placeholder={allowNull ? "unknown" : "0"}
        className={cn(inputCls, "h-8 px-2 text-right text-xs tabular-nums", percent && "pr-6", t !== "" && !Number.isFinite(Number(t)) && "border-[#D8524F]")}
        onChange={(e) => {
          const s = e.target.value; setT(s);
          if (s.trim() === "") { const nv = allowNull ? null : 0; last.current = nv; onChange(nv); return; }
          const n = Number(s); if (!Number.isFinite(n)) return;
          const nv = percent ? n / 100 : n; last.current = nv; onChange(nv);
        }} />
      {percent && <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">%</span>}
    </div>
  );
}
function Lbl({ children, hint }: { children: ReactNode; hint?: string }) {
  return <div className="mb-1 text-[11px] font-medium text-[#323D4F]">{children}{hint && <span className="ml-1 font-normal text-muted-foreground">{hint}</span>}</div>;
}
function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "teal" | "orange" | "navy" }) {
  return (
    <div className={cn("rounded-lg border bg-white p-3", tone === "orange" && "border-[#E98E2E]/40 bg-[#FFF7EF]", tone === "navy" && "border-[#323D4F]/20 bg-[#F4F6F9]")}>
      <div className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("mt-1 text-lg font-semibold tabular-nums text-[#323D4F]", tone === "teal" && "text-[#127A80]")}>{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}
const Note = ({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" | "lock" }) => (
  <div className={cn("flex gap-2 rounded-lg px-3 py-2 text-xs", tone === "warn" ? "border border-[#FF6A0D]/30 bg-[#FFF1E8] text-[#9A3A05]" : tone === "lock" ? "bg-[#323D4F]/[.06] text-[#323D4F]" : "bg-[#E4F8F9] text-[#0F5F64]")}>
    {tone === "warn" ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : tone === "lock" ? <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
    <div className="min-w-0">{children}</div>
  </div>
);
const DISCLAIMER = "Indicative average cash-recovery tariff. Not a regulator-approved tariff and not proof of affordability.";

/* ---------------- annual columns ---------------- */
type YK = Exclude<keyof YearInput, "year">;
const YCOLS: { k: YK; label: string; unit: string; percent?: boolean; mode?: "annual_total" | "drivers" }[] = [
  { k: "connections", label: "Connections", unit: "no." },
  { k: "consumption", label: "Consumption", unit: "m³/conn/month" },
  { k: "nrw", label: "NRW", unit: "%", percent: true },
  { k: "capacity", label: "Capacity", unit: "m³/yr" },
  { k: "collection", label: "Collection eff.", unit: "%", percent: true },
  { k: "opex", label: "OPEX total", unit: "/yr", mode: "annual_total" },
  { k: "variableShare", label: "Volume-driven OPEX", unit: "%", percent: true, mode: "annual_total" },
  { k: "fixedOpex", label: "Fixed OPEX", unit: "/yr", mode: "drivers" },
  { k: "variableCostPerM3", label: "Variable cost", unit: "/m³", mode: "drivers" },
  { k: "savingsEligibleShare", label: "O&M saving-eligible", unit: "%", percent: true },
  { k: "appliedTariff", label: "Applied tariff", unit: "/m³" },
  { k: "otherReceipts", label: "Other receipts", unit: "/yr" },
];
const blankYear = (year: number): YearInput => ({ year, connections: null, consumption: null, nrw: null, capacity: null, collection: null, opex: null, fixedOpex: null, variableCostPerM3: null, variableShare: null, savingsEligibleShare: null, appliedTariff: null, otherReceipts: null });

function YearGrid({ x, set, ro }: { x: TariffInputs; set: (f: (d: TariffInputs) => void) => void; ro: boolean }) {
  const first = x.years[0]?.year ?? new Date().getFullYear();
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Horizon {x.years[0]?.year ?? "-"} to {x.years[x.years.length - 1]?.year ?? "-"} ({x.years.length} years). Percent columns are entered as percentages and stored as proportions (0 to 1). Blank means unknown, not zero.</span>
        {!ro && <div className="ml-auto flex gap-1.5">
          <label className="flex items-center gap-1">First year <input type="number" className={cn(inputCls, "h-8 w-20 px-2 text-xs")} value={first} onChange={(e) => { const n = Number(e.target.value); if (Number.isInteger(n)) set((d) => { d.years.forEach((y, i) => { y.year = n + i; }); }); }} /></label>
          <Btn variant="outline" className="h-8 text-xs" onClick={() => set((d) => { const last = d.years[d.years.length - 1]; d.years.push(last ? { ...clone(last), year: last.year + 1 } : blankYear(first)); })} data-testid="button-add-year"><Plus className="h-3.5 w-3.5" /> Year</Btn>
          <Btn variant="outline" className="h-8 text-xs" disabled={x.years.length <= 1} onClick={() => set((d) => { d.years.pop(); })} data-testid="button-remove-year"><Trash2 className="h-3.5 w-3.5" /> Last year</Btn>
        </div>}
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[1100px] text-xs">
          <thead className="bg-[#F4F6F9] text-[#5B6678]"><tr><th className="sticky left-0 bg-[#F4F6F9] px-2 py-2 text-left">Year</th>{YCOLS.map((c) => <th key={c.k} className={cn("px-1.5 py-2 text-right font-medium", c.mode && c.mode !== x.opexMode && "opacity-40")}>{c.label}<div className="font-normal text-[10px]">{c.unit}</div></th>)}</tr></thead>
          <tbody>{x.years.map((y, i) => (
            <tr key={i} className="border-t">
              <td className="sticky left-0 bg-white px-2 font-mono">{y.year}</td>
              {YCOLS.map((c) => <td key={c.k} className={cn("px-1 py-1", c.mode && c.mode !== x.opexMode && "opacity-40")}><NumIn label={`${y.year} ${c.label}`} value={y[c.k]} percent={c.percent} disabled={ro} className="min-w-[78px]" onChange={(v) => set((d) => { d.years[i][c.k] = v; })} /></td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">Faded columns are not used by the selected OPEX mode but are kept as entered.</p>
    </div>
  );
}

/* ---------------- interventions ---------------- */
const IV: { k: "collection" | "nrw" | "om"; title: string; target: string; hint: string }[] = [
  { k: "collection", title: "Improve collection efficiency", target: "Target collection efficiency", hint: "Ramps each year's baseline toward the target. Baseline is never assumed measured if left unknown." },
  { k: "nrw", title: "Reduce non-revenue water", target: "Target NRW", hint: "Avoided production lowers volume-driven OPEX only; demand is held fixed so extra sales are not double counted." },
  { k: "om", title: "Reduce O&M costs", target: "Saving on eligible O&M", hint: "Applied only to the confirmed saving-eligible share of OPEX each year." },
];
function InterventionCard({ k, x, set, ro, actionIds }: { k: "collection" | "nrw" | "om"; x: TariffInputs; set: (f: (d: TariffInputs) => void) => void; ro: boolean; actionIds: string[] }) {
  const meta = IV.find((m) => m.k === k)!;
  const iv: Intervention = x.interventions[k] ?? blankIntervention(x.years[0]?.year ?? 2030);
  const up = (f: (i: Intervention) => void) => set((d) => { d.interventions[k] = d.interventions[k] ?? blankIntervention(d.years[0]?.year ?? 2030); f(d.interventions[k]); });
  const max = k === "nrw" ? 99 : 100;
  return (
    <div className={cn("rounded-xl border p-4 transition", iv.enabled ? "border-[#127A80]/40 bg-[#F3FBFB]" : "bg-white")} data-testid={`intervention-${k}`}>
      <div className="flex items-start justify-between gap-3">
        <div><div className="text-sm font-semibold text-[#323D4F]">{meta.title}</div><p className="mt-0.5 text-[11px] text-muted-foreground">{meta.hint}</p></div>
        <label className="flex shrink-0 items-center gap-2 text-xs">
          <span>{iv.enabled ? "On" : "Off"}</span>
          <button type="button" role="switch" aria-checked={iv.enabled} disabled={ro} onClick={() => up((i) => { i.enabled = !i.enabled; })} className={cn("relative h-5 w-9 rounded-full transition disabled:opacity-50", iv.enabled ? "bg-[#127A80]" : "bg-[#C9D1DC]")} data-testid={`toggle-${k}`}>
            <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform", iv.enabled ? "translate-x-4" : "translate-x-0.5")} />
          </button>
        </label>
      </div>
      <div className="mt-3">
        <Lbl hint="(percent, stored as proportion)">{meta.target}</Lbl>
        <div className="flex items-center gap-3">
          <input type="range" min={0} max={max} step={0.5} disabled={ro} value={known(iv.target) ? iv.target * 100 : 0} onChange={(e) => up((i) => { i.target = Number(e.target.value) / 100; })} className="flex-1 accent-[#127A80]" aria-label={meta.target} data-testid={`slider-${k}`} />
          <NumIn value={iv.target} percent disabled={ro} className="w-24" label={`${meta.target} value`} onChange={(v) => up((i) => { i.target = v; })} />
        </div>
        {iv.enabled && !known(iv.target) && <p className="mt-1 text-[11px] text-[#9A3A05]">Set a target before this intervention can be calculated.</p>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div><Lbl>Start year</Lbl><NumIn value={iv.startYear} allowNull={false} disabled={ro} onChange={(v) => up((i) => { i.startYear = Math.round(v ?? 0); })} /></div>
        <div><Lbl hint="years">Phase-in</Lbl><NumIn value={iv.rampYears} allowNull={false} disabled={ro} onChange={(v) => up((i) => { i.rampYears = Math.max(1, Math.round(v ?? 1)); })} /></div>
        <div><Lbl hint="optional">End year</Lbl><NumIn value={iv.endYear} disabled={ro} onChange={(v) => up((i) => { i.endYear = v === null ? null : Math.round(v); })} /></div>
        <div><Lbl hint="one-off, start year">CAPEX</Lbl><NumIn value={iv.capex} allowNull={false} disabled={ro} onChange={(v) => up((i) => { i.capex = v ?? 0; })} /></div>
        <div><Lbl hint="per year">Recurring OPEX</Lbl><NumIn value={iv.annualOpex} allowNull={false} disabled={ro} onChange={(v) => up((i) => { i.annualOpex = v ?? 0; })} /></div>
        <div><Lbl hint="M4 link">Action ID</Lbl>
          <input list={`m4-actions-${k}`} disabled={ro} value={iv.actionId} onChange={(e) => up((i) => { i.actionId = e.target.value; })} className={cn(inputCls, "h-8 px-2 text-xs")} placeholder="none" data-testid={`input-action-${k}`} />
          <datalist id={`m4-actions-${k}`}>{actionIds.map((a) => <option key={a} value={a} />)}</datalist>
        </div>
      </div>
      {iv.actionId && (x.projects ?? []).some((p) => p.id === iv.actionId) && (iv.capex > 0 || iv.annualOpex > 0) && <p className="mt-2 text-[11px] text-[#9A3A05]">This action is also a project with its own costs. Remove CAPEX/OPEX here to avoid double counting.</p>}
    </div>
  );
}

/* ---------------- schedules ---------------- */
function ScheduleEditor({ title, s, onChange, ro }: { title: string; s: Schedule | null; onChange: (s: Schedule | null) => void; ro: boolean }) {
  if (!s) return (
    <div className="rounded-xl border border-dashed p-4 text-sm">
      <div className="font-semibold text-[#323D4F]">{title}</div>
      <p className="mt-1 text-xs text-muted-foreground">Not supplied. Bills for this schedule are not assessed.</p>
      {!ro && <Btn variant="outline" className="mt-3 h-8 text-xs" onClick={() => onChange({ minimumVolume: 0, minimumCharge: 0, chargeAtZero: true, blocks: [{ upTo: null, rate: 0 }] })}><Plus className="h-3.5 w-3.5" /> Add block schedule</Btn>}
    </div>
  );
  const up = (f: (d: Schedule) => void) => { const d = clone(s); f(d); onChange(d); };
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="flex items-center justify-between"><div className="text-sm font-semibold text-[#323D4F]">{title}</div>{!ro && <button className="text-xs text-muted-foreground hover:text-[#D8524F]" onClick={() => onChange(null)}>Remove</button>}</div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div><Lbl hint="m³">Minimum volume</Lbl><NumIn value={s.minimumVolume} allowNull={false} disabled={ro} onChange={(v) => up((d) => { d.minimumVolume = v ?? 0; })} /></div>
        <div><Lbl>Minimum charge</Lbl><NumIn value={s.minimumCharge} allowNull={false} disabled={ro} onChange={(v) => up((d) => { d.minimumCharge = v ?? 0; })} /></div>
        <label className="flex items-end gap-2 pb-2 text-xs"><input type="checkbox" disabled={ro} checked={s.chargeAtZero} onChange={(e) => up((d) => { d.chargeAtZero = e.target.checked; })} className="accent-[#127A80]" /> Charge at zero use</label>
      </div>
      <table className="mt-3 w-full text-xs">
        <thead className="text-[#5B6678]"><tr><th className="py-1 text-left font-medium">Block up to (m³)</th><th className="py-1 text-left font-medium">Rate per m³</th><th /></tr></thead>
        <tbody>{s.blocks.map((b, i) => (
          <tr key={i}>
            <td className="py-1 pr-2"><NumIn value={b.upTo} disabled={ro} label="Block limit" onChange={(v) => up((d) => { d.blocks[i].upTo = v; })} /></td>
            <td className="py-1 pr-2"><NumIn value={b.rate} allowNull={false} disabled={ro} label="Block rate" onChange={(v) => up((d) => { d.blocks[i].rate = v ?? 0; })} /></td>
            <td className="w-8">{!ro && s.blocks.length > 1 && <button aria-label="Remove block" onClick={() => up((d) => { d.blocks.splice(i, 1); })}><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}</td>
          </tr>
        ))}</tbody>
      </table>
      <p className="mt-1 text-[11px] text-muted-foreground">Blank limit = unlimited (final block only).</p>
      {!ro && <Btn variant="ghost" className="mt-1 h-7 text-xs" onClick={() => up((d) => { d.blocks.push({ upTo: null, rate: 0 }); })}><Plus className="h-3.5 w-3.5" /> Block</Btn>}
    </div>
  );
}

/* ---------------- JSON editor (advanced) ---------------- */
function JsonEditor<T>({ value, onChange, ro, testid, validate }: { value: T; onChange: (v: T) => void; ro: boolean; testid: string; validate?: (v: unknown) => string | null }) {
  const [t, setT] = useState(JSON.stringify(value, null, 2));
  const [err, setErr] = useState<string | null>(null);
  const ser = JSON.stringify(value);
  const last = useRef(ser);
  useEffect(() => { if (ser !== last.current) { last.current = ser; setT(JSON.stringify(value, null, 2)); setErr(null); } }, [ser]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <textarea spellCheck={false} readOnly={ro} rows={10} value={t} data-testid={testid}
        onChange={(e) => { setT(e.target.value); try { const v = JSON.parse(e.target.value); const m = validate?.(v) ?? null; setErr(m); if (!m) { last.current = JSON.stringify(v); onChange(v as T); } } catch { setErr("Not valid JSON yet; draft unchanged."); } }}
        className={cn(inputCls, "h-auto py-2 font-mono text-[11px] leading-relaxed", err && "border-[#D8524F]")} />
      {err && <p className="mt-1 text-[11px] text-[#9A3A05]">{err}</p>}
    </div>
  );
}

/* ---------------- charts ---------------- */
function ChartTip({ active, payload, label, unit }: { active?: boolean; payload?: { name: string; value: number | null; color: string }[]; label?: string | number; unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold text-[#323D4F]">{label}</div>
      {payload.map((p) => <div key={p.name} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} />{p.name}: <strong className="tabular-nums">{known(p.value) ? `${nf(2).format(p.value)} ${unit}` : "Not available"}</strong></div>)}
    </div>
  );
}
function TariffChart({ r, refLine, year, onYear, mode }: { r: Result; refLine: Map<number, number>; year: number | null; onYear: (y: number) => void; mode: "baseline" | "compare" }) {
  const data = [...new Set([...r.without.map(w=>w.year),...refLine.keys()])].sort((a,b)=>a-b).map(year=>{
    const w=r.without.find(w=>w.year===year),improved=r.with.find(w=>w.year===year);
    return {year,base:w?.requiredTariff??null,with:improved?.requiredTariff??null,applied:w?.appliedTariff??null,om:w?.omTariff??null,ref:refLine.get(year)??null};
  });
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} onClick={(e) => { const y = Number((e as { activeLabel?: unknown } | null)?.activeLabel); if (Number.isFinite(y)) onYear(y); }}>
        <CartesianGrid stroke="#E7EBF0" vertical={false} />
        <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#5B6678" }} />
        <YAxis tick={{ fontSize: 11, fill: "#5B6678" }} tickFormatter={(v: number) => short(v)} width={52} />
        <Tooltip content={<ChartTip unit={`${r.currency}/m³`} />} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {year !== null && <ReferenceLine x={year} stroke="#1ED3D9" strokeDasharray="3 3" />}
        <Line type="monotone" dataKey="base" name={mode === "compare" ? "Required, without interventions" : "Required average tariff"} stroke={C.navy} strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} />
        {mode === "compare" && <Line type="monotone" dataKey="with" name="Required, with interventions" stroke={C.teal} strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} />}
        {mode === "baseline" && <Line type="stepAfter" dataKey="applied" name="Applied average tariff" stroke={C.orange} strokeWidth={1.5} dot={false} connectNulls={false} />}
        {mode === "baseline" && <Line type="monotone" dataKey="om" name="O&M break-even" stroke={C.grey} strokeDasharray="4 3" dot={false} connectNulls={false} />}
        {refLine.size > 0 && <Line type="monotone" dataKey="ref" name="Workbook reference (separate method)" stroke={C.yellow} strokeDasharray="2 4" strokeWidth={2} dot={false} connectNulls />}
      </LineChart>
    </ResponsiveContainer>
  );
}
function EffectChart({ r }: { r: Result }) {
  const data = r.effects.map((e) => ({ year: e.year, collection: e.collectionTariff, nrw: e.nrwTariff, om: e.omTariff, combined: e.combinedTariff }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#E7EBF0" vertical={false} />
        <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#5B6678" }} />
        <YAxis tick={{ fontSize: 11, fill: "#5B6678" }} tickFormatter={(v: number) => short(v)} width={52} />
        <Tooltip content={<ChartTip unit={`${r.currency}/m³ lower`} />} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="collection" name="Collection alone" fill={C.cyan} />
        <Bar dataKey="nrw" name="NRW alone" fill={C.blue} />
        <Bar dataKey="om" name="O&M alone" fill={C.yellow} />
        <Bar dataKey="combined" name="Combined (interacting)" fill={C.teal} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const ROWS: { k: keyof Annual; label: string; d?: number; p?: boolean }[] = [
  { k: "requiredTariff", label: "Required average tariff", d: 2 }, { k: "appliedTariff", label: "Applied average tariff", d: 2 }, { k: "omTariff", label: "O&M break-even tariff", d: 2 },
  { k: "demand", label: "Demand (m³)" }, { k: "production", label: "Production (m³)" }, { k: "billedVolume", label: "Billed sales (m³)" }, { k: "unmetDemand", label: "Unmet demand (m³)" },
  { k: "nrw", label: "NRW", p: true }, { k: "collection", label: "Collection efficiency", p: true },
  { k: "opex", label: "Operating costs" }, { k: "capex", label: "CAPEX" }, { k: "grants", label: "Grants" }, { k: "loanDraw", label: "Loan drawdown" }, { k: "equity", label: "Equity" }, { k: "debtService", label: "Debt service" },
  { k: "requiredReserve", label: "Required reserve" }, { k: "requiredRevenue", label: "Collectible revenue requirement" }, { k: "billedRevenue", label: "Billed revenue" }, { k: "collectedRevenue", label: "Collected revenue" },
  { k: "coverage", label: "O&M coverage", p: true }, { k: "cashGap", label: "Financing shortfall" }, { k: "cashSurplus", label: "Annual cash surplus" }, { k: "closingCash", label: "Closing cash" },
];
function AnnualTable({ rows, year, onYear }: { rows: Annual[]; year: number | null; onYear: (y: number) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-xs">
        <thead className="bg-[#F4F6F9] text-[#5B6678]"><tr><th className="sticky left-0 bg-[#F4F6F9] px-2 py-2 text-left font-medium">Line</th>{rows.map((r) => <th key={r.year} className={cn("cursor-pointer px-2 py-2 text-right font-mono", r.year === year && "bg-[#DDF5F6] text-[#0F5F64]")} onClick={() => onYear(r.year)}>{r.year}</th>)}</tr></thead>
        <tbody>{ROWS.map((row) => (
          <tr key={row.k} className="border-t">
            <td className="sticky left-0 whitespace-nowrap bg-white px-2 py-1.5 text-[#323D4F]">{row.label}</td>
            {rows.map((r) => { const v = r[row.k] as N; return <td key={r.year} className={cn("whitespace-nowrap px-2 py-1.5 text-right tabular-nums", r.year === year && "bg-[#F3FBFB]", !known(v) && "text-[#B0B8C4]")}>{known(v) ? (row.p ? pct(v) : fmt(v, row.d ?? 0)) : "n/a"}</td>; })}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function explain(rows: Annual[], year: number): string[] {
  const i = rows.findIndex((r) => r.year === year); if (i <= 0) return ["First forecast year: no prior year to compare."];
  const a = rows[i - 1], b = rows[i]; const out: string[] = [];
  const d = (k: keyof Annual, label: string, isPct = false) => { const x = a[k] as N, y = b[k] as N; if (known(x) && known(y) && Math.abs(y - x) > 1e-9) out.push(`${label} ${y > x ? "rose" : "fell"} from ${isPct ? pct(x) : fmt(x)} to ${isPct ? pct(y) : fmt(y)}.`); };
  d("opex", "Operating costs"); d("billedVolume", "Billed sales (m³)"); d("collection", "Collection efficiency", true); d("debtService", "Debt service");
  d("capex", "CAPEX"); d("grants", "Grants"); d("loanDraw", "Loan drawdown"); d("requiredReserve", "Required reserve");
  if (known(b.unmetDemand) && b.unmetDemand > 0) out.push(`Capacity constrains supply: ${fmt(b.unmetDemand)} m³ of demand is not delivered.`);
  return out.length ? out : ["No driver changed materially from the prior year."];
}

/* ---------------- source-reference helpers ---------------- */
function collectIds(v: unknown, out = new Set<string>(), depth = 0): Set<string> {
  if (depth > 5 || !v || typeof v !== "object") return out;
  if (Array.isArray(v)) { v.forEach((x) => collectIds(x, out, depth + 1)); return out; }
  const o = v as Record<string, unknown>;
  for (const k of ["action_id", "actionId", "id", "code"]) if (typeof o[k] === "string" && (o[k] as string).length < 40) out.add(o[k] as string);
  Object.values(o).forEach((x) => collectIds(x, out, depth + 1));
  return out;
}
function refMap(ref: Record<string, unknown>[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const r of ref) { const y = Number(r.year); const t = r.workbookTariff ?? r.tariff ?? r.referenceTariff; if (Number.isInteger(y) && known(t)) m.set(y, t); }
  return m;
}

/* =================================================================== */
/*                        Module 6 main simulator                       */
/* =================================================================== */
type Tab = "required" | "ops" | "structure" | "runs";
export function TariffStudioPanel({ planId, editable }: { planId: string; editable: boolean }) {
  const me = useMe();
  const { toast } = useToast();
  const q = useGetTariffStudio(planId, { query: { enabled: !!planId, queryKey: getGetTariffStudioQueryKey(planId) } });
  const studio = q.data;
  const refresh = useInvalidate(planId);

  const scenarios = useMemo(() => [...(studio?.scenarios ?? [])].sort((a, b) => (SCEN_ORDER.indexOf(a.code) + 9) % 12 - (SCEN_ORDER.indexOf(b.code) + 9) % 12), [studio?.scenarios]);
  const [code, setCode] = useState("");
  const scen = scenarios.find((s) => s.code === code) ?? scenarios.find((s) => s.code === "SC-BASE") ?? scenarios[0];
  const [draft, setDraft] = useState<TariffInputs | null>(null);
  const [baseVersion, setBaseVersion] = useState(0);
  const [baseSourceHash, setBaseSourceHash] = useState("");
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("required");
  const [year, setYear] = useState<number | null>(null);
  const [viewRun, setViewRun] = useState<string | null>(null);
  const [tableMode, setTableMode] = useState<"without" | "with">("without");
  const [pendingScen, setPendingScen] = useState<string | null>(null);
  const [serverCheck, setServerCheck] = useState<string | null>(null);
  const initFor = useRef("");

  useEffect(() => {
    if (!scen) return;
    const key = scen.code;
    if (initFor.current !== key) {
      initFor.current = key;
      setDraft(asInputs(scen.inputs) ? clone(asInputs(scen.inputs)!) : null);
      setBaseVersion(scen.version); setBaseSourceHash(studio?.sourceHash??""); setDirty(false); setViewRun(null); setServerCheck(null);
    } else if (!dirty && scen.version !== baseVersion) {
      setDraft(asInputs(scen.inputs) ? clone(asInputs(scen.inputs)!) : null); setBaseVersion(scen.version); setBaseSourceHash(studio?.sourceHash??"");
    }
  }, [scen, dirty, baseVersion]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const save = useSaveTariffSettings();
  const preview = usePreviewTariff();
  const createRun = useCreateTariffRun();
  const select = useSelectTariffRun();
  const busy = save.isPending || createRun.isPending || select.isPending;

  const role = me.role;
  const locked = !!studio?.locked;
  const canEdit = !!studio?.canEdit && editable && !locked && role !== "viewer";
  const canSelect = !!studio?.canReview && !locked && (role === "admin" || role === "ttl");
  const runs = useMemo(() => (studio?.runs ?? []).filter((r) => r.scenarioCode === scen?.code).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [studio?.runs, scen?.code]);
  const openRun: TariffStudioRunsItem | undefined = runs.find((r) => r.id === viewRun);
  const ro = !canEdit || !!openRun || busy;
  const shown = openRun ? asInputs(openRun.inputs) : draft;
  const live = useMemo(() => runPreview(draft), [draft]);
  const result = openRun ? asResult(openRun.results) : live.result;
  const reference = useMemo(() => (studio?.reference ?? []) as Record<string, unknown>[], [studio?.reference]);
  const refLine = useMemo(() => refMap(reference), [reference]);
  const actionIds = useMemo(() => [...collectIds(studio?.sourceData?.M4 ?? studio?.sourceData?.m4)].slice(0, 200), [studio?.sourceData]);
  const sourceChanged = !!baseSourceHash && studio?.sourceHash !== baseSourceHash;
  const serverAhead = !!scen && dirty && scen.version !== baseVersion;

  useEffect(() => { if (result && (year === null || !result.without.some((r) => r.year === year))) setYear(result.without[0]?.year ?? null); }, [result, year]);

  const set = (f: (d: TariffInputs) => void) => { if (ro || !draft) return; const d = clone(draft); f(d); setDraft(d); setDirty(true); setServerCheck(null); };

  const doSave = (then?: () => void) => {
    if (!scen || !draft || !studio) return;
    save.mutate({ id: planId, data: { scenarioCode: scen.code, version: baseVersion, sourceHash: baseSourceHash, inputs: draft as unknown as Record<string, unknown> } }, {
      onSuccess: (res) => { const s = res.scenarios.find((x) => x.code === scen.code); setDirty(false); if (s) { setBaseVersion(s.version); const si = asInputs(s.inputs); if (si) setDraft(clone(si)); } refresh(res); toast({ title: "Scenario settings saved", description: "Run the calculation to create an immutable result." }); then?.(); },
      onError: (e) => toast({ title: "Save failed - your draft is kept", description: errMsg(e), variant: "destructive" }),
    });
  };
  const doRun = () => {
    if (!scen || !studio || dirty) return;
    createRun.mutate({ id: planId, data: { scenarioCode: scen.code, version: baseVersion, sourceHash: baseSourceHash } }, {
      onSuccess: (res) => { refresh(res); setTab("runs"); toast({ title: "Calculation run saved", description: "Recalculated on the server with the shared engine." }); },
      onError: (e) => toast({ title: "Run failed", description: errMsg(e), variant: "destructive" }),
    });
  };
  const doSelect = (runId: string) => {
    if (!scen) return;
    select.mutate({ id: planId, data: { runId, version: scen.version } }, {
      onSuccess: (res) => { refresh(res); toast({ title: "Run selected for the business plan", description: "Selection is not regulatory approval." }); },
      onError: (e) => toast({ title: "Selection failed", description: errMsg(e), variant: "destructive" }),
    });
  };
  const doServerCheck = () => {
    if (!scen || !draft || !studio) return;
    preview.mutate({ id: planId, data: { scenarioCode: scen.code, version: baseVersion, sourceHash: baseSourceHash, inputs: draft as unknown as Record<string, unknown> } }, {
      onSuccess: (res) => { const r = asResult((res as Record<string, unknown>).results ?? res); const a = r?.with.map((x) => x.requiredTariff); const b = live.result?.with.map((x) => x.requiredTariff); setServerCheck(r && JSON.stringify(a) === JSON.stringify(b) ? "Server preview matches the live preview." : "Server preview differs from the live preview; save and run to use the server result."); },
      onError: (e) => setServerCheck(`Server preview failed: ${errMsg(e)}`),
    });
  };
  const switchScen = (c: string) => { if (c === scen?.code) return; if (dirty) setPendingScen(c); else { setCode(c); } };

  if (q.isLoading) return <div className="space-y-3" data-testid="tariff-loading"><div className="h-12 animate-pulse rounded-lg bg-[#F4F6F9]" /><div className="h-64 animate-pulse rounded-lg bg-[#F4F6F9]" /><div className="h-40 animate-pulse rounded-lg bg-[#F4F6F9]" /></div>;
  if (q.isError || !studio) return <ErrorState message={errMsg(q.error, "The tariff simulator could not be loaded.")} onRetry={() => q.refetch()} />;
  if (!scen) return <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No scenarios are defined for this plan. Define Conservative, Base and Ambitious scenarios in Module 1 first.</div>;

  const sel = result?.without.find((r) => r.year === year);
  const selW = result?.with.find((r) => r.year === year);
  const eff = result?.effects.find((r) => r.year === year);
  const cur = result?.currency ?? shown?.currency ?? "";
  const selectedRun = runs.find((r) => r.id === scen.selectedRunId);

  return (
    <div className="space-y-4" data-testid="tariff-studio">
      {/* header strip */}
      <div className="rounded-xl border bg-gradient-to-br from-[#F3FBFB] to-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#127A80]">Tariff simulator · utility cash recovery</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{DISCLAIMER}</div>
          </div>
          <div className="ml-auto flex rounded-lg bg-[#323D4F]/[.06] p-0.5 text-sm" role="tablist" aria-label="Scenario">
            {scenarios.map((s) => <button key={s.code} role="tab" aria-selected={s.code === scen.code} onClick={() => switchScen(s.code)} className={cn("rounded-md px-3 py-1.5", s.code === scen.code && "bg-white font-medium text-[#323D4F] shadow-sm")} data-testid={`tab-scenario-${s.code}`}>{s.name}</button>)}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {openRun ? <Pill tone="navy">Viewing saved run (read-only)</Pill> : dirty ? <Pill tone="amber">Draft preview · unsaved</Pill> : <Pill tone="blue">Draft preview · settings v{baseVersion} saved</Pill>}
          {selectedRun ? <Pill tone="green">Selected for plan: run {selectedRun.id.slice(0, 8)}{selectedRun.stale ? " (stale)" : ""}</Pill> : <Pill>No run selected for plan</Pill>}
          {locked && <Pill tone="neutral">Locked: module under review or approved</Pill>}
          {result && !result.complete && <Pill tone="amber">Incomplete inputs</Pill>}
          <div className="ml-auto flex flex-wrap gap-2">
            {canEdit && !openRun && <Btn variant="outline" className="h-8" disabled={!dirty || busy || !draft} onClick={() => doSave()} data-testid="button-tariff-save"><Save className="h-3.5 w-3.5" /> {save.isPending ? "Saving..." : "Save settings"}</Btn>}
            {canEdit && !openRun && <Btn className="h-8" disabled={dirty || busy || !draft} title={dirty ? "Save the draft before running" : undefined} onClick={doRun} data-testid="button-tariff-run"><Play className="h-3.5 w-3.5" /> {createRun.isPending ? "Running..." : "Run calculation"}</Btn>}
            {openRun && <Btn variant="outline" className="h-8" onClick={() => setViewRun(null)} data-testid="button-close-run"><X className="h-3.5 w-3.5" /> Back to draft</Btn>}
          </div>
        </div>
        {dirty && canEdit && !openRun && <p className="mt-2 text-[11px] text-[#9A3A05]">Save settings before running. Unsaved drafts cannot be calculated as a run.</p>}
      </div>

      {serverAhead && <Note tone="warn">These scenario settings were changed elsewhere (now v{scen.version}; your draft is based on v{baseVersion}). Your edits are kept. Saving will be rejected until you reload. <button className="ml-1 font-medium underline" onClick={() => { const si = asInputs(scen.inputs); setDraft(si ? clone(si) : null); setBaseVersion(scen.version); setDirty(false); }} data-testid="button-tariff-reload">Discard my draft and load latest</button></Note>}
      {openRun && <Note tone="lock">Immutable run {openRun.id.slice(0, 8)} · {fmtDateTime(openRun.createdAt)} · engine {openRun.engineVersion}{openRun.stale ? " · STALE: source data or settings changed since this run" : ""}. Your draft is untouched.</Note>}
      {!canEdit && !openRun && <Note tone="lock">{locked ? "Module 6 is ready for review or approved; tariff settings are locked." : "Read-only access. Previews update from saved settings only."}</Note>}
      {!openRun && live.error && <Note tone="warn">Cannot calculate preview: {live.error}</Note>}
      {!draft && !openRun && canEdit && <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No simulation inputs yet for {scen.name}. <Btn className="ml-2 h-8" onClick={() => { setDraft({ currency: "PHP", opexMode: "annual_total", years: Array.from({ length: 10 }, (_, i) => blankYear(new Date().getFullYear() + 1 + i)), projects: null, openingCash: null, priorReserve: null, reserveMonths: null, interventions: { collection: blankIntervention(new Date().getFullYear() + 1), nrw: blankIntervention(new Date().getFullYear() + 1), om: blankIntervention(new Date().getFullYear() + 1) }, currentSchedule: null, proposedSchedule: null, monthlyIncome: null, evidence: [], notes: "" }); setDirty(true); }} data-testid="button-start-inputs">Start blank inputs</Btn></div>}

      <div className="flex flex-wrap gap-1 border-b" role="tablist">
        {([["required", "Required tariff"], ["ops", "Operational improvements"], ["structure", "Tariff structure & affordability"], ["runs", "Assumptions, evidence & runs"]] as [Tab, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("-mb-px border-b-2 px-3 py-2 text-sm transition", tab === k ? "border-[#127A80] font-medium text-[#323D4F]" : "border-transparent text-muted-foreground hover:text-[#323D4F]")} data-testid={`tab-tariff-${k}`}>{l}</button>
        ))}
      </div>

      {/* year selector */}
      {result && tab !== "runs" && tab !== "structure" && <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="mr-1 text-muted-foreground">Selected year</span>
        {result.without.map((r) => <button key={r.year} onClick={() => setYear(r.year)} className={cn("rounded-md border px-2 py-1 font-mono", r.year === year ? "border-[#127A80] bg-[#127A80] text-white" : "bg-white hover:border-[#127A80]/50")} data-testid={`year-${r.year}`}>{r.year}</button>)}
      </div>}

      {tab === "required" && (result && sel ? <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Kpi label={`Required tariff ${year}`} value={`${fmt(sel.requiredTariff, 2)}`} sub={`${cur}/m³ · without interventions`} tone="teal" />
          <Kpi label="Applied tariff" value={fmt(sel.appliedTariff, 2)} sub={`${cur}/m³ as entered`} />
          <Kpi label="O&M break-even" value={fmt(sel.omTariff, 2)} sub={`${cur}/m³`} />
          <Kpi label="Financing shortfall" value={fmt(sel.cashGap)} sub={`${cur} · closing cash ${fmt(sel.closingCash)}`} tone={known(sel.cashGap) && sel.cashGap > 0 ? "orange" : undefined} />
          <Kpi label="Operating costs" value={fmt(sel.opex)} sub={cur} />
          <Kpi label="Revenue requirement" value={fmt(sel.requiredRevenue)} sub={`${cur} collectible`} />
          <Kpi label="Billed sales" value={fmt(sel.billedVolume)} sub="m³" />
          <Kpi label="Collected revenue" value={fmt(sel.collectedRevenue)} sub={`${cur} at applied tariff`} />
        </div>
        <Card className="p-4">
          <div className="text-sm font-semibold text-[#323D4F]">Baseline required tariff (business as usual)</div>
          <p className="text-[11px] text-muted-foreground">Click a year to sync KPIs. The workbook reference is a different method (Excel reconstruction) shown only for comparison.</p>
          <TariffChart r={result} refLine={refLine} year={year} onYear={setYear} mode="baseline" />
        </Card>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-4"><div className="text-sm font-semibold text-[#323D4F]">Why {year} changes</div><ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6678]">{explain(result.without, year!).map((t, i) => <li key={i}>{t}</li>)}</ul></Card>
          <Card className="p-4"><div className="text-sm font-semibold text-[#323D4F]">Calculation warnings</div><ul className="mt-2 max-h-40 list-disc space-y-1 overflow-auto pl-4 text-xs text-[#5B6678]">{result.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></Card>
        </div>
        <div><div className="mb-2 text-sm font-semibold text-[#323D4F]">Annual detail, without interventions ({cur})</div><AnnualTable rows={result.without} year={year} onYear={setYear} /></div>
      </div> : <EmptyResult />)}

      {tab === "ops" && shown && <div className="space-y-4">
        <div className="grid gap-3 lg:grid-cols-3">{IV.map((m) => <InterventionCard key={m.k} k={m.k} x={shown} set={set} ro={ro} actionIds={actionIds} />)}</div>
        <p className="text-[11px] text-muted-foreground">Linking an action ID records the M4 link only; it does not import costs or effects. Slider and numeric field share the same value.</p>
        {result && sel && selW ? <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Kpi label={`Without interventions ${year}`} value={fmt(sel.requiredTariff, 2)} sub={`${cur}/m³`} tone="navy" />
            <Kpi label="With interventions" value={fmt(selW.requiredTariff, 2)} sub={`${cur}/m³`} tone="teal" />
            <Kpi label="Combined reduction" value={fmt(eff?.combinedTariff, 2)} sub={`${cur}/m³ (not sum of parts)`} />
            <Kpi label="Net cash benefit" value={fmt(eff?.netBenefit)} sub={`${cur} in ${year}`} tone={known(eff?.netBenefit) && eff!.netBenefit! < 0 ? "orange" : undefined} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-4"><div className="text-sm font-semibold text-[#323D4F]">Required tariff: without vs with interventions</div><TariffChart r={result} refLine={new Map()} year={year} onYear={setYear} mode="compare" /></Card>
            <Card className="p-4"><div className="text-sm font-semibold text-[#323D4F]">Tariff reduction by intervention</div><p className="text-[11px] text-muted-foreground">Each bar alone vs baseline; combined accounts for interaction, so parts need not add up.</p><EffectChart r={result} /></Card>
          </div>
          <div>
            <div className="mb-2 flex items-center gap-2"><span className="text-sm font-semibold text-[#323D4F]">Annual detail</span>
              <div className="flex rounded-lg bg-[#323D4F]/[.06] p-0.5 text-xs">{(["without", "with"] as const).map((m) => <button key={m} onClick={() => setTableMode(m)} className={cn("rounded-md px-2.5 py-1", tableMode === m && "bg-white font-medium shadow-sm")}>{m === "without" ? "Without" : "With"} interventions</button>)}</div>
            </div>
            <AnnualTable rows={tableMode === "with" ? result.with : result.without} year={year} onYear={setYear} />
          </div>
        </> : <EmptyResult />}
      </div>}

      {tab === "structure" && shown && <div className="space-y-4">
        <Note>Block schedules show household bills at 10, 20 and 30 m³. The equivalent average tariff is a different measure from a residential bill, and neither is a regulator-approved schedule. Scaling an average tariff does not prove a block structure collects the required revenue.</Note>
        <div className="grid gap-3 lg:grid-cols-2">
          <ScheduleEditor title="Current schedule" s={shown.currentSchedule} ro={ro} onChange={(s) => set((d) => { d.currentSchedule = s; })} />
          <ScheduleEditor title="Proposed schedule" s={shown.proposedSchedule} ro={ro} onChange={(s) => set((d) => { d.proposedSchedule = s; })} />
        </div>
        <div className="max-w-xs"><Lbl hint={`${shown.currency}/month, blank if not supplied`}>Household monthly income</Lbl><NumIn value={shown.monthlyIncome} disabled={ro} onChange={(v) => set((d) => { d.monthlyIncome = v; })} /></div>
        {result && <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-[#F4F6F9] text-xs text-[#5B6678]"><tr><th className="px-3 py-2 text-left">Monthly use</th><th className="px-3 py-2 text-right">Current bill</th><th className="px-3 py-2 text-right">Proposed bill</th><th className="px-3 py-2 text-right">Proposed bill / income</th></tr></thead>
            <tbody>{result.bills.map((b) => <tr key={b.volume} className="border-t"><td className="px-3 py-2">{b.volume} m³</td><td className="px-3 py-2 text-right tabular-nums">{known(b.current) ? fmt(b.current, 2) : "Not assessed"}</td><td className="px-3 py-2 text-right tabular-nums">{known(b.proposed) ? fmt(b.proposed, 2) : "Not assessed"}</td><td className="px-3 py-2 text-right tabular-nums">{known(b.incomeShare) ? pct(b.incomeShare) : "Not assessed"}</td></tr>)}</tbody>
          </table>
        </div>}
      </div>}

      {tab === "runs" && <div className="space-y-5">
        {sourceChanged && <Note tone="warn">Source modules changed since these assumptions were loaded. Compare the current source data below before accepting your overrides.
          <button className="ml-2 underline" onClick={()=>{setBaseSourceHash(studio!.sourceHash);setDirty(true);}}>I have reconciled the current source data</button>
        </Note>}
        {shown && <Card className="p-4">
          <div className="text-sm font-semibold text-[#323D4F]">Assumptions</div>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <div><Lbl>Currency</Lbl><input disabled={ro} maxLength={3} value={shown.currency} onChange={(e) => set((d) => { d.currency = e.target.value.toUpperCase(); })} className={cn(inputCls, "h-8 px-2 text-xs uppercase")} data-testid="input-currency" /></div>
            <div><Lbl>OPEX mode</Lbl><select disabled={ro} value={shown.opexMode} onChange={(e) => set((d) => { d.opexMode = e.target.value as TariffInputs["opexMode"]; })} className={cn(inputCls, "h-8 px-2 text-xs")} data-testid="select-opex-mode"><option value="annual_total">Annual total</option><option value="drivers">Fixed + per m³ drivers</option></select></div>
            <div><Lbl>Opening cash</Lbl><NumIn value={shown.openingCash} disabled={ro} onChange={(v) => set((d) => { d.openingCash = v; })} /></div>
            <div><Lbl>Prior required reserve</Lbl><NumIn value={shown.priorReserve} disabled={ro} onChange={(v) => set((d) => { d.priorReserve = v; })} /></div>
            <div><Lbl hint="0-12">Reserve months of OPEX</Lbl><NumIn value={shown.reserveMonths} disabled={ro} onChange={(v) => set((d) => { d.reserveMonths = v; })} /></div>
          </div>
          <div className="mt-5"><Lbl>Annual inputs</Lbl><YearGrid x={shown} set={set} ro={ro} /></div>
          <div className="mt-5">
            <Lbl>Investment programme</Lbl>
            <div className="flex flex-wrap gap-2 text-xs">
              {([["null", "Unconfirmed"], ["none", "Confirmed: no investments"], ["list", "Projects listed"]] as const).map(([k, l]) => {
                const st = shown.projects === null ? "null" : shown.projects.length ? "list" : "none";
                return <button key={k} disabled={ro} onClick={() => set((d) => { d.projects = k === "null" ? null : k === "none" ? [] : d.projects?.length ? d.projects : [{ id: "P1", name: "", actionId: "", owner: "", commissioningYear: d.years[0]?.year ?? 2030, usefulLife: 30, interest: 0, term: 20, grace: 0, tranches: [{ year: d.years[0]?.year ?? 2030, amount: 0, grant: 0, loan: 0, equity: 0 }] }]; })} className={cn("rounded-lg border px-3 py-1.5 disabled:opacity-60", st === k ? "border-[#127A80] bg-[#E4F8F9] font-medium text-[#0F5F64]" : "bg-white")} data-testid={`projects-${k}`}>{l}</button>;
              })}
            </div>
            {shown.projects && shown.projects.length > 0 && <div className="mt-3 space-y-2">
              <div className="overflow-x-auto rounded-lg border"><table className="w-full text-xs"><thead className="bg-[#F4F6F9] text-[#5B6678]"><tr><th className="px-2 py-1.5 text-left">Project</th><th className="px-2 text-left">Action</th><th className="px-2 text-right">Commissioned</th><th className="px-2 text-right">Interest</th><th className="px-2 text-right">Term / grace</th><th className="px-2 text-right">Total spend</th><th className="px-2 text-right">Grant / loan / equity</th></tr></thead>
                <tbody>{shown.projects.map((p) => { const t = (k: "amount" | "grant" | "loan" | "equity") => p.tranches.reduce((s, x) => s + (x[k] ?? 0), 0); return <tr key={p.id} className="border-t"><td className="px-2 py-1.5">{p.id} {p.name}</td><td className="px-2">{p.actionId || "-"}</td><td className="px-2 text-right">{p.commissioningYear}</td><td className="px-2 text-right">{pct(p.interest, 2)}</td><td className="px-2 text-right">{p.term} / {p.grace} yrs</td><td className="px-2 text-right tabular-nums">{fmt(t("amount"))}</td><td className="px-2 text-right tabular-nums">{fmt(t("grant"))} / {fmt(t("loan"))} / {fmt(t("equity"))}</td></tr>; })}</tbody></table></div>
              <details className="rounded-lg border bg-white p-3"><summary className="cursor-pointer text-xs font-medium text-[#323D4F]">Advanced: edit projects and tranches (JSON; interest is a proportion, e.g. 0.05 = 5%)</summary>
                <div className="mt-2"><JsonEditor value={shown.projects} ro={ro} testid="json-projects" validate={(v) => Array.isArray(v) ? null : "Projects must be an array."} onChange={(v) => set((d) => { d.projects = v; })} /></div></details>
            </div>}
          </div>
        </Card>}

        {shown && <Card className="p-4">
          <div className="flex items-center justify-between"><div className="text-sm font-semibold text-[#323D4F]">Source evidence</div>{!ro && <Btn variant="outline" className="h-8 text-xs" onClick={() => set((d) => { d.evidence.push({ field: "", source: "", period: "", scope: "", quality: "assumption", note: "" }); })} data-testid="button-add-evidence"><Plus className="h-3.5 w-3.5" /> Evidence</Btn>}</div>
          {shown.evidence.length === 0 ? <p className="mt-2 text-xs text-muted-foreground">No provenance recorded. Every input without evidence is treated as an unconfirmed assumption.</p> :
            <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[760px] text-xs"><thead className="text-[#5B6678]"><tr>{["Field", "Source", "Period", "Scope", "Quality", "Note", ""].map((h) => <th key={h} className="pb-1 text-left font-medium">{h}</th>)}</tr></thead>
              <tbody>{shown.evidence.map((ev, i) => <tr key={i}>
                {(["field", "source", "period", "scope"] as const).map((k) => <td key={k} className="py-1 pr-1"><input disabled={ro} value={ev[k]} onChange={(e) => set((d) => { d.evidence[i][k] = e.target.value; })} className={cn(inputCls, "h-8 px-2 text-xs")} /></td>)}
                <td className="py-1 pr-1"><select disabled={ro} value={ev.quality} onChange={(e) => set((d) => { d.evidence[i].quality = e.target.value as Evidence["quality"]; })} className={cn(inputCls, "h-8 px-2 text-xs")}><option value="observed">Observed</option><option value="supplied_projection">Supplied projection</option><option value="inferred">Inferred</option><option value="assumption">Assumption</option></select></td>
                <td className="py-1 pr-1"><input disabled={ro} value={ev.note} onChange={(e) => set((d) => { d.evidence[i].note = e.target.value; })} className={cn(inputCls, "h-8 px-2 text-xs")} /></td>
                <td>{!ro && <button aria-label="Remove evidence" onClick={() => set((d) => { d.evidence.splice(i, 1); })}><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}</td>
              </tr>)}</tbody></table></div>}
          <div className="mt-4"><Lbl>Notes</Lbl><textarea disabled={ro} rows={3} value={shown.notes} onChange={(e) => set((d) => { d.notes = e.target.value; })} className={cn(inputCls, "h-auto py-2 text-xs")} data-testid="input-tariff-notes" /></div>
        </Card>}

        <Card className="p-4">
          <div className="text-sm font-semibold text-[#323D4F]">Diagnostics and method</div>
          <p className="mt-1 text-xs text-[#5B6678]">Method B (default): utility-specific indicative cash recovery, engine {result?.engineVersion ?? "studio-cash"}. Required revenue covers OPEX, net-funded CAPEX, debt service and reserve top-up less other receipts, divided by billed sales times collection efficiency. Method A (workbook reconstruction) is shown separately as a reference only.</p>
          {studio.diagnostics.length > 0 ? <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#9A3A05]">{studio.diagnostics.map((d, i) => <li key={i}>{d}</li>)}</ul> : <p className="mt-2 text-xs text-[#3F6E22]">No source reconciliation diagnostics.</p>}
          {!openRun && canEdit && <div className="mt-3 flex items-center gap-2"><Btn variant="ghost" className="h-8 text-xs" disabled={!draft || preview.isPending} onClick={doServerCheck} data-testid="button-server-preview">{preview.isPending ? "Checking..." : "Check live preview against server"}</Btn>{serverCheck && <span className="text-xs text-[#5B6678]">{serverCheck}</span>}</div>}
          {reference.length > 0 && <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-[#323D4F]">Workbook reference (Method A, read-only)</summary>
            <div className="mt-2 overflow-x-auto"><table className="w-full text-xs"><thead className="text-[#5B6678]"><tr>{Object.keys(reference[0]).map((k) => <th key={k} className="px-2 py-1 text-left font-medium">{k}</th>)}</tr></thead><tbody>{reference.map((r, i) => <tr key={i} className="border-t">{Object.keys(reference[0]).map((k) => <td key={k} className="px-2 py-1 tabular-nums">{known(r[k]) ? fmt(r[k] as number, 2) : String(r[k] ?? "")}</td>)}</tr>)}</tbody></table></div></details>}
          <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-[#323D4F]">Source data used for reconciliation (M1/M4/M5/M6, read-only)</summary><pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-[#F4F6F9] p-3 text-[11px]">{JSON.stringify(studio.sourceData, null, 2)}</pre></details>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#323D4F]"><History className="h-4 w-4" /> Saved runs · {scen.name}</div>
          <p className="mt-1 text-[11px] text-muted-foreground">Draft preview → saved calculated run → run selected for the business plan. Selecting a run is a reviewer step and is not regulatory approval.</p>
          {runs.length === 0 ? <div className="mt-3 rounded-lg border border-dashed px-4 py-6 text-center text-xs text-muted-foreground">No runs yet. Save settings, then run the calculation.</div> :
            <ul className="mt-3 divide-y rounded-lg border bg-white">{runs.map((r) => { const rr = asResult(r.results); const first = rr?.with[0]; return (
              <li key={r.id} className={cn("flex flex-wrap items-center gap-3 px-3 py-2.5", viewRun === r.id && "bg-[#F3FBFB]")} data-testid={`row-run-${r.id}`}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#323D4F]">Run {r.id.slice(0, 8)} {r.selected && <Pill tone="green">Selected for plan</Pill>} {r.stale && <Pill tone="amber">Stale</Pill>}</div>
                  <div className="text-xs text-muted-foreground">{fmtDateTime(r.createdAt)} · {r.engineVersion}{first ? ` · ${first.year} required ${fmt(first.requiredTariff, 2)} ${rr?.currency}/m³` : ""}</div>
                </div>
                <Btn variant="ghost" className="h-8 text-xs" onClick={() => { setViewRun(r.id); setTab("required"); }} data-testid={`button-open-run-${r.id}`}><Eye className="h-3.5 w-3.5" /> Open</Btn>
                {canSelect && !r.selected && <Btn variant="navy" className="h-8 text-xs" disabled={busy || r.stale || dirty} title={r.stale ? "Stale runs cannot be selected" : dirty ? "Save or discard draft edits first" : undefined} onClick={() => doSelect(r.id)} data-testid={`button-select-run-${r.id}`}><CheckCircle2 className="h-3.5 w-3.5" /> Select for plan</Btn>}
              </li>); })}</ul>}
          {!canSelect && <p className="mt-2 text-[11px] text-muted-foreground">{locked ? "Selection is locked while the module is under review or approved." : "Only reviewers can select a run for the business plan."}</p>}
        </Card>
      </div>}

      {pendingScen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#323D4F]/40 p-4" role="dialog" aria-modal>
        <Card className="max-w-md p-5">
          <div className="font-semibold text-[#323D4F]">Unsaved tariff settings</div>
          <p className="mt-1 text-sm text-muted-foreground">Your {scen.name} draft has unsaved edits. Save them, or discard them before switching scenario.</p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Btn variant="ghost" onClick={() => setPendingScen(null)}>Stay</Btn>
            <Btn variant="outline" onClick={() => { const c = pendingScen; setPendingScen(null); setDirty(false); initFor.current = ""; setCode(c); }} data-testid="button-discard-scenario">Discard and switch</Btn>
            {canEdit && <Btn onClick={() => { const c = pendingScen; setPendingScen(null); doSave(() => { initFor.current = ""; setCode(c); }); }}>Save and switch</Btn>}
          </div>
        </Card>
      </div>}
    </div>
  );
}
function EmptyResult() {
  return <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No result to show. Complete the inputs in Assumptions, evidence & runs; missing values are shown as gaps, never filled in.</div>;
}

/* =================================================================== */
/*                     Module 5: inputs + quick sensitivity              */
/* =================================================================== */
export function TariffInputsSummary({ planId }: { planId: string }) {
  const q = useGetTariffStudio(planId, { query: { enabled: !!planId, queryKey: getGetTariffStudioQueryKey(planId) } });
  const [code, setCode] = useState("");
  const [dc, setDc] = useState(0);
  const [dn, setDn] = useState(0);
  const scen = q.data?.scenarios.find((s) => s.code === code) ?? q.data?.scenarios.find((s) => s.code === "base") ?? q.data?.scenarios[0];
  const x = asInputs(scen?.inputs);
  const base = useMemo(() => runPreview(x), [x]);
  const sens = useMemo(() => {
    if (!x || (dc === 0 && dn === 0)) return null;
    const y = clone(x);
    y.years.forEach((r) => { if (known(r.collection)) r.collection = Math.min(1, Math.max(0, r.collection + dc / 100)); if (known(r.nrw)) r.nrw = Math.min(0.99, Math.max(0, r.nrw + dn / 100)); });
    return runPreview(y);
  }, [x, dc, dn]);
  if (q.isLoading) return <div className="h-40 animate-pulse rounded-xl bg-[#F4F6F9]" />;
  if (q.isError) return <ErrorState message={errMsg(q.error, "Tariff simulation inputs could not be loaded.")} onRetry={() => q.refetch()} />;
  if (!scen) return null;
  const cur = x?.currency ?? "";
  return (
    <div className="rounded-xl border bg-white p-4" data-testid="m5-tariff-inputs">
      <div className="flex flex-wrap items-center gap-2">
        <div><div className="text-sm font-semibold text-[#323D4F]">Inputs used by tariff simulation</div><p className="text-[11px] text-muted-foreground">Saved settings for the selected scenario (v{scen.version}). Edited in Module 6.</p></div>
        <select value={scen.code} onChange={(e) => setCode(e.target.value)} className={cn(inputCls, "ml-auto h-8 w-auto px-2 text-xs")}>{q.data!.scenarios.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select>
      </div>
      {!x ? <p className="mt-3 text-xs text-muted-foreground">No simulation inputs saved for this scenario yet.</p> : <>
        <div className="mt-3 overflow-x-auto rounded-lg border"><table className="w-full text-xs">
          <thead className="bg-[#F4F6F9] text-[#5B6678]"><tr><th className="px-2 py-1.5 text-left">Year</th><th className="px-2 text-right">Demand (m³)</th><th className="px-2 text-right">OPEX ({cur})</th><th className="px-2 text-right">NRW</th><th className="px-2 text-right">Collection</th><th className="px-2 text-right">Applied tariff</th><th className="px-2 text-right">Other receipts</th></tr></thead>
          <tbody>{x.years.map((y) => <tr key={y.year} className="border-t"><td className="px-2 py-1 font-mono">{y.year}</td><td className="px-2 text-right tabular-nums">{known(y.connections) && known(y.consumption) ? fmt(y.connections * y.consumption * 12) : "n/a"}</td><td className="px-2 text-right tabular-nums">{x.opexMode === "drivers" ? `${fmt(y.fixedOpex)} + ${fmt(y.variableCostPerM3, 2)}/m³` : fmt(y.opex)}</td><td className="px-2 text-right">{pct(y.nrw)}</td><td className="px-2 text-right">{pct(y.collection)}</td><td className="px-2 text-right">{fmt(y.appliedTariff, 2)}</td><td className="px-2 text-right">{fmt(y.otherReceipts)}</td></tr>)}</tbody>
        </table></div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#5B6678]">
          <span>Financing: {x.projects === null ? "investment programme unconfirmed" : x.projects.length === 0 ? "confirmed no investments" : `${x.projects.length} project(s)`}</span>
          <span>Opening cash {fmt(x.openingCash)} · reserve {fmt(x.reserveMonths)} months</span>
          <span>{x.evidence.length} evidence record(s)</span>
        </div>
        {(q.data?.diagnostics.length ?? 0) > 0 && <details className="mt-2"><summary className="cursor-pointer text-[11px] font-medium text-[#9A3A05]">Source-to-model reconciliation: {q.data!.diagnostics.length} item(s)</summary><ul className="mt-1 list-disc pl-4 text-[11px] text-[#9A3A05]">{q.data!.diagnostics.map((d, i) => <li key={i}>{d}</li>)}</ul></details>}
        <div className="mt-4 rounded-lg bg-[#F3FBFB] p-3">
          <div className="text-xs font-semibold text-[#323D4F]">Quick sensitivity</div>
          <p className="text-[11px] text-muted-foreground">Same engine and saved data as Module 6. Temporary; nothing is saved.</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <label className="text-[11px]">Collection efficiency shift: <strong>{dc > 0 ? "+" : ""}{dc} pts</strong><input type="range" min={-20} max={20} step={1} value={dc} onChange={(e) => setDc(Number(e.target.value))} className="w-full accent-[#127A80]" /></label>
            <label className="text-[11px]">NRW shift: <strong>{dn > 0 ? "+" : ""}{dn} pts</strong><input type="range" min={-20} max={20} step={1} value={dn} onChange={(e) => setDn(Number(e.target.value))} className="w-full accent-[#127A80]" /></label>
          </div>
          {base.error ? <p className="mt-2 text-[11px] text-[#9A3A05]">{base.error}</p> : base.result && <div className="mt-2 flex flex-wrap gap-4 text-xs">
            {[base.result.without[0], base.result.without[base.result.without.length - 1]].map((r, i) => { const s = sens?.result?.without.find((z) => z.year === r.year); return <span key={i}>{r.year} required: <strong className="tabular-nums">{fmt(r.requiredTariff, 2)}</strong>{sens && <> → <strong className="tabular-nums text-[#127A80]">{fmt(s?.requiredTariff, 2)}</strong></>} {cur}/m³</span>; })}
          </div>}
          <Link href={`/plans/${planId}/modules/6`} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#127A80] hover:underline" data-testid="link-open-m6">Open full simulator in Module 6 <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </>}
    </div>
  );
}

/* =================================================================== */
/*                      Module 7: simulated KPI pathways                 */
/* =================================================================== */
function selectedRuns(s: Studio | undefined) {
  return (s?.scenarios ?? []).map((sc) => ({ sc, run: s?.runs.find((r) => r.id === sc.selectedRunId) }));
}
export function TariffKpiPathways({ planId }: { planId: string }) {
  const q = useGetTariffStudio(planId, { query: { enabled: !!planId, queryKey: getGetTariffStudioQueryKey(planId) } });
  if (q.isLoading) return <div className="h-32 animate-pulse rounded-xl bg-[#F4F6F9]" />;
  if (q.isError) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  const list = selectedRuns(q.data).filter((x) => x.run);
  return (
    <div className="rounded-xl border bg-white p-4" data-testid="m7-simulated-pathways">
      <div className="text-sm font-semibold text-[#323D4F]">Simulated KPI pathways (from selected tariff run)</div>
      <p className="text-[11px] text-muted-foreground">Model outputs with interventions, not historical actuals or verified outcomes. Manual targets above are kept as entered; compare rather than overwrite.</p>
      {!list.length ? <p className="mt-3 text-xs text-muted-foreground">No run has been selected for the plan yet. <Link href={`/plans/${planId}/modules/6`} className="text-[#127A80] underline">Go to Module 6</Link>.</p> :
        list.map(({ sc, run }) => { const r = asResult(run!.results); if (!r) return null; return (
          <div key={sc.code} className="mt-3">
            <div className="mb-1 flex items-center gap-2 text-xs font-medium text-[#323D4F]">{sc.name} {run!.stale && <Pill tone="amber">Stale</Pill>}</div>
            <div className="overflow-x-auto rounded-lg border"><table className="w-full text-xs"><thead className="bg-[#F4F6F9] text-[#5B6678]"><tr><th className="px-2 py-1.5 text-left">Year</th><th className="px-2 text-right">Connections</th><th className="px-2 text-right">NRW</th><th className="px-2 text-right">Collection</th><th className="px-2 text-right">O&M coverage</th><th className="px-2 text-right">Required tariff</th><th className="px-2 text-right">Closing cash</th></tr></thead>
              <tbody>{r.with.map((a) => <tr key={a.year} className="border-t"><td className="px-2 py-1 font-mono">{a.year}</td><td className="px-2 text-right">{fmt(a.connections)}</td><td className="px-2 text-right">{pct(a.nrw)}</td><td className="px-2 text-right">{pct(a.collection)}</td><td className="px-2 text-right">{pct(a.coverage)}</td><td className="px-2 text-right">{fmt(a.requiredTariff, 2)}</td><td className="px-2 text-right">{fmt(a.closingCash)}</td></tr>)}</tbody></table></div>
          </div>); })}
    </div>
  );
}

/* =================================================================== */
/*                      Module 8: selection summary                      */
/* =================================================================== */
export function TariffSelectionSummary({ planId }: { planId: string }) {
  const q = useGetTariffStudio(planId, { query: { enabled: !!planId, queryKey: getGetTariffStudioQueryKey(planId) } });
  if (q.isLoading) return <div className="h-24 animate-pulse rounded-xl bg-[#F4F6F9]" />;
  if (q.isError) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  return (
    <div className="rounded-xl border bg-white p-4" data-testid="m8-tariff-selection">
      <div className="text-sm font-semibold text-[#323D4F]">Tariff runs selected for the business plan</div>
      <p className="text-[11px] text-muted-foreground">{DISCLAIMER} Scenarios without a selected run appear as "Not selected" in outputs; Base results are never substituted.</p>
      <ul className="mt-3 divide-y rounded-lg border">{selectedRuns(q.data).map(({ sc, run }) => { const r = asResult(run?.results); const f = r?.without[0], l = r?.without[r.without.length - 1]; return (
        <li key={sc.code} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
          <span className="w-28 font-medium text-[#323D4F]">{sc.name}</span>
          {run ? <><Pill tone={run.stale ? "amber" : "green"}>{run.stale ? "Selected · stale" : "Selected"}</Pill><span className="text-muted-foreground">Run {run.id.slice(0, 8)} · {fmtDateTime(run.createdAt)} · {run.engineVersion}</span>{f && l && <span className="ml-auto tabular-nums">Required {f.year}: {fmt(f.requiredTariff, 2)} · {l.year}: {fmt(l.requiredTariff, 2)} {r?.currency}/m³</span>}</> : <span className="text-muted-foreground">Not selected</span>}
        </li>); })}</ul>
      <Link href={`/plans/${planId}/modules/6`} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#127A80] hover:underline" data-testid="link-m8-to-m6">Review runs in Module 6 <ArrowRight className="h-3.5 w-3.5" /></Link>
    </div>
  );
}
