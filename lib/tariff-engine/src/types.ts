export type N = number | null;
export interface Evidence { field: string; source: string; period: string; scope: string; quality: "observed" | "supplied_projection" | "inferred" | "assumption"; note: string }
/** All ratios are proportions (0..1). Costs and revenues are nominal currency units, volume m³/year. */
export interface YearInput {
  year: number; connections: N; consumption: N; nrw: N; capacity: N; collection: N;
  opex: N; fixedOpex: N; variableCostPerM3: N; variableShare: N; savingsEligibleShare: N;
  appliedTariff: N; otherReceipts: N;
}
export interface Project {
  id: string; name: string; actionId: string; owner: string; commissioningYear: number;
  usefulLife: number; interest: number; term: number; grace: number;
  tranches: {year:number; amount:number; grant:number; loan:number; equity:number}[];
}
export interface Intervention {
  enabled: boolean; target: N; startYear: number; rampYears: number;
  capex: number; annualOpex: number; endYear: number | null; actionId: string;
}
export interface Schedule { minimumVolume: number; minimumCharge: number; chargeAtZero: boolean; blocks: {upTo:N; rate:number}[] }
export interface TariffInputs {
  currency: string; opexMode: "annual_total" | "drivers"; years: YearInput[];
  projects: Project[] | null; openingCash: N; priorReserve: N; reserveMonths: N;
  interventions: {collection:Intervention; nrw:Intervention; om:Intervention};
  currentSchedule: Schedule | null; proposedSchedule: Schedule | null; monthlyIncome: N;
  evidence: Evidence[]; notes: string;
}
export interface Annual {
  year:number; connections:N; nrw:N; collection:N; demand:N; production:N; billedVolume:N; unmetDemand:N;
  opex:N; capex:N; grants:N; loanDraw:N; equity:N; debtService:N; depreciation:N;
  requiredReserve:N; requiredRevenue:N; requiredTariff:N; omTariff:N; appliedTariff:N;
  billedRevenue:N; collectedRevenue:N; coverage:N; cashGap:N; cashSurplus:N; closingCash:N;
}
export interface Result {
  engineVersion:string; currency:string; without:Annual[]; with:Annual[];
  effects:{year:number; collectionTariff:N; nrwTariff:N; omTariff:N; combinedTariff:N; netBenefit:N}[];
  bills:{volume:number; current:N; proposed:N; incomeShare:N}[];
  warnings:string[]; complete:boolean;
}
