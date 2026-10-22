export * from "./types";
export * from "./workbook-reference";
import type {N,TariffInputs,Annual,Result,Schedule,Intervention} from "./types";
export const ENGINE_VERSION = "studio-cash-1.0.0";
export const known = (v:unknown):v is number => typeof v==="number" && Number.isFinite(v);
const sum = (...v:N[]):N => v.every(known)?v.reduce<number>((a,b)=>a+b!,0):null;
const mul = (a:N,b:N):N => known(a)&&known(b)?a*b:null;
const div = (a:N,b:N):N => known(a)&&known(b)&&b>0?a/b:null;
const minus = (a:N,b:N):N => known(a)&&known(b)?a-b:null;
export function blankIntervention(year:number):Intervention {
  return {enabled:false,target:null,startYear:year,rampYears:1,capex:0,annualOpex:0,endYear:null,actionId:""};
}
export function blankInputs(start=2030,end=2039,currency="PHP"):TariffInputs {
  return {currency,opexMode:"annual_total",years:Array.from({length:end-start+1},(_,i)=>({
    year:start+i,connections:null,consumption:null,nrw:null,capacity:null,collection:null,opex:null,fixedOpex:null,
    variableCostPerM3:null,variableShare:null,savingsEligibleShare:null,appliedTariff:null,otherReceipts:null,
  })),projects:null,openingCash:null,priorReserve:null,reserveMonths:null,
  interventions:{collection:blankIntervention(start),nrw:blankIntervention(start),om:blankIntervention(start)},
  currentSchedule:null,proposedSchedule:null,monthlyIncome:null,evidence:[],notes:""};
}
export function validateInputs(x:TariffInputs):void {
  if(!x || !/^[A-Z]{3}$/.test(x.currency))throw new Error("Currency must be a three-letter code.");
  if(!["annual_total","drivers"].includes(x.opexMode)||!Array.isArray(x.years)||!x.years.length||x.years.length>50)throw new Error("Provide 1–50 annual input rows and an OPEX mode.");
  const years=x.years.map(y=>y.year);
  if(years.some((y,i)=>!Number.isInteger(y)||y<1900||y>2200||(i>0&&y!==years[i-1]+1)))throw new Error("Forecast years must be consecutive and increasing.");
  for(const y of x.years) {
    for(const k of ["connections","consumption","nrw","capacity","collection","opex","fixedOpex","variableCostPerM3","variableShare","savingsEligibleShare","appliedTariff","otherReceipts"] as const)
      if(y[k]===undefined)throw new Error(`${y.year}: ${k} must be a number or explicit null.`);
    for(const [k,v] of Object.entries(y))if(k!=="year" && v!==null && (!known(v)||v<0))throw new Error(`${y.year}: ${k} must be a nonnegative number or null.`);
    for(const k of ["nrw","collection","variableShare","savingsEligibleShare"] as const)if(known(y[k])&&(y[k]!>1||(k==="nrw"&&y[k]===1)))throw new Error(`${k} uses proportions: 0–1; NRW must be below 1.`);
  }
  for(const k of ["openingCash","priorReserve","reserveMonths","monthlyIncome"] as const)
    if(x[k]!==null&&(!known(x[k])||(k!=="openingCash"&&x[k]!<0)))throw new Error(`Invalid ${k}.`);
  if(x.reserveMonths!==null&&x.reserveMonths>12)throw new Error("Reserve months must be between 0 and 12.");
  const ids=new Set<string>();
  for(const p of x.projects??[]) {
    if(!p.id||ids.has(p.id))throw new Error("Projects need unique identifiers; reconcile duplicate M4/M5 projects.");
    ids.add(p.id);
    if(!Number.isInteger(p.term)||p.term<1||p.term>100||!Number.isInteger(p.grace)||p.grace<0||p.grace>50||!Number.isInteger(p.usefulLife)||p.usefulLife<1||!known(p.interest)||p.interest<0||p.interest>1)throw new Error("Invalid project financing terms.");
    if(!Number.isInteger(p.commissioningYear)||!Array.isArray(p.tranches))throw new Error("Provide commissioning year and annual tranches.");
    for(const t of p.tranches) {
      if(!Number.isInteger(t.year)||![t.amount,t.grant,t.loan,t.equity].every(v=>known(v)&&v>=0))throw new Error("Invalid investment tranche.");
      if(t.grant+t.loan+t.equity>t.amount+0.001)throw new Error("Project funding exceeds tranche expenditure.");
    }
  }
  if(!x.interventions||!["collection","nrw","om"].every(k=>k in x.interventions)||Object.keys(x.interventions).length!==3)throw new Error("Provide exactly the collection, NRW and O&M intervention settings.");
  for(const [k,i] of Object.entries(x.interventions)) {
    if(typeof i.enabled!=="boolean"||typeof i.actionId!=="string")throw new Error("Invalid intervention enabled/link values.");
    if(!Number.isInteger(i.startYear)||!Number.isInteger(i.rampYears)||i.rampYears<1||i.rampYears>50||![i.capex,i.annualOpex].every(v=>known(v)&&v>=0))throw new Error("Invalid intervention timing/cost.");
    if(i.endYear!==null&&(!Number.isInteger(i.endYear)||i.endYear<i.startYear))throw new Error("Intervention end must follow its start.");
    if(i.enabled&&(!known(i.target)||i.target<0||i.target>1||(k==="nrw"&&i.target===1)))throw new Error("Enabled intervention targets must be proportions between 0 and 1 (NRW below 1).");
    if(i.enabled&&i.actionId&&(x.projects??[]).some(p=>p.id===i.actionId||p.actionId===i.actionId)&&(i.capex>0||i.annualOpex>0))throw new Error("Linked project already contains costs; do not enter the same costs again on its intervention.");
  }
  const links=Object.values(x.interventions).filter(i=>i.enabled&&i.actionId).map(i=>i.actionId);
  if(new Set(links).size!==links.length)throw new Error("One action cannot be credited by multiple interventions; reconcile its effects first.");
  if(!Array.isArray(x.evidence)||typeof x.notes!=="string")throw new Error("Provide evidence entries and notes.");
  for(const s of [x.currentSchedule,x.proposedSchedule])if(s) {
    if(![s.minimumVolume,s.minimumCharge].every(v=>known(v)&&v>=0)||!s.blocks.length)throw new Error("Invalid block schedule.");
    let last=s.minimumVolume;
    s.blocks.forEach((b,i)=>{
      if(!known(b.rate)||b.rate<0||(b.upTo===null?i!==s.blocks.length-1:!known(b.upTo)||b.upTo<=last))throw new Error("Tariff block limits must increase; only the final block may be unlimited.");
      if(b.upTo!==null)last=b.upTo;
    });
  }
}
export function bill(s:Schedule|null,q:number):N {
  if(!s)return null;
  if(q===0&&!s.chargeAtZero)return 0;
  let cost=s.minimumCharge,previous=s.minimumVolume;
  if(q<=previous)return cost;
  for(const b of s.blocks) {
    const upper=b.upTo??Infinity;
    cost+=Math.max(0,Math.min(q,upper)-previous)*b.rate;
    if(q<=upper)return cost;
    previous=upper;
  }
  return null;
}
function active(i:Intervention,year:number) {return i.enabled&&year>=i.startYear&&(i.endYear===null||year<=i.endYear);}
function target(base:N,i:Intervention,year:number):N {
  if(!active(i,year))return base;
  return known(base)&&known(i.target)?base+(i.target-base)*Math.min(1,(year-i.startYear+1)/i.rampYears):null;
}
function forecast(x:TariffInputs,enabled:Set<string>,warnings:Set<string>):Annual[] {
  let cash=x.openingCash,prior=x.priorReserve;
  return x.years.map(y=>{
    const interventions=Object.entries(x.interventions).filter(([k,i])=>enabled.has(k)&&active(i,y.year));
    const collection=enabled.has("collection")?target(y.collection,x.interventions.collection,y.year):y.collection;
    const nrw=enabled.has("nrw")?target(y.nrw,x.interventions.nrw,y.year):y.nrw;
    const demand=mul(mul(y.connections,y.consumption),12);
    const required=div(demand,minus(1,nrw));
    const production=known(required)?known(y.capacity)?Math.min(required,y.capacity):required:null;
    const billedVolume=mul(production,minus(1,nrw));
    if(y.capacity===null)warnings.add("Supply capacity is unknown; supply feasibility has not been established.");
    const baselineRequired=div(demand,minus(1,y.nrw));
    const baselineProduction=known(baselineRequired)?known(y.capacity)?Math.min(baselineRequired,y.capacity):baselineRequired:null;
    // Fixed-demand mode: never award extra sales as well as avoided production.
    const baselineBilled=mul(baselineProduction,minus(1,y.nrw));
    const delivered=known(billedVolume)&&known(baselineBilled)?Math.min(billedVolume,baselineBilled):null;
    const inputForDelivered=div(delivered,minus(1,nrw));
    let opex=x.opexMode==="drivers"?sum(y.fixedOpex,mul(inputForDelivered,y.variableCostPerM3)):y.opex;
    if(x.opexMode==="annual_total"&&nrw!==y.nrw) {
      const ratio=baselineProduction===0?1:div(inputForDelivered,baselineProduction);
      opex=known(y.opex)&&known(y.variableShare)&&known(ratio)?y.opex*((1-y.variableShare)+y.variableShare*ratio):null;
      if(y.variableShare===null)warnings.add("NRW savings require a confirmed volume-driven OPEX share; fixed salaries are not reduced.");
    }
    if(enabled.has("om")&&active(x.interventions.om,y.year)) {
      const saving=target(0,x.interventions.om,y.year);
      opex=known(opex)&&known(y.savingsEligibleShare)&&known(saving)?opex*(1-y.savingsEligibleShare*saving):null;
      if(y.savingsEligibleShare===null)warnings.add("O&M savings require a confirmed eligible cost share.");
    }
    opex=sum(opex,interventions.reduce((s,[,i])=>s+i.annualOpex,0));
    let capex:N=x.projects===null?null:0,grants:N=capex,loanDraw:N=capex,equity:N=capex,debtService:N=capex,depreciation:N=capex;
    for(const p of x.projects??[]) {
      for(const t of p.tranches) {
        if(t.year===y.year){capex!+=t.amount;grants!+=t.grant;loanDraw!+=t.loan;equity!+=t.equity;}
        const elapsed=y.year-t.year,paid=Math.min(p.term,Math.max(0,elapsed-p.grace));
        const outstanding=elapsed>=0?t.loan*(1-paid/p.term):0;
        if(outstanding>0){debtService!+=outstanding*p.interest;if(elapsed>=p.grace)debtService!+=Math.min(outstanding,t.loan/p.term);}
      }
      if(y.year>=p.commissioningYear&&y.year<p.commissioningYear+p.usefulLife)depreciation!+=p.tranches.reduce((s,t)=>s+t.amount,0)/p.usefulLife;
    }
    capex=sum(capex,interventions.reduce((s,[,i])=>s+(y.year===i.startYear?i.capex:0),0));
    const uses=sum(opex,minus(minus(minus(capex,grants),loanDraw),equity),debtService);
    const reserve=mul(opex,div(x.reserveMonths,12));
    const net=minus(sum(uses,minus(reserve,prior)),y.otherReceipts);
    const requiredRevenue=known(net)?Math.max(0,net):null;
    const denominator=mul(delivered,collection);
    const requiredTariff=div(requiredRevenue,denominator);
    const billedRevenue=mul(y.appliedTariff,delivered),collectedRevenue=mul(billedRevenue,collection);
    const surplus=minus(sum(collectedRevenue,y.otherReceipts),uses);
    cash=sum(cash,surplus);prior=reserve;
    if(requiredTariff===null)warnings.add(`${y.year}: required tariff unavailable—complete demand, costs, collection, financing and reserve inputs; billed volume and collection must be positive.`);
    if(cash===null)warnings.add("Cash balance unavailable: opening cash or annual cash flows are incomplete.");
    return {year:y.year,connections:y.connections,nrw,collection,demand,production:inputForDelivered,billedVolume:delivered,unmetDemand:minus(demand,delivered),
      opex,capex,grants,loanDraw,equity,debtService,depreciation,requiredReserve:reserve,requiredRevenue,requiredTariff,
      omTariff:div(opex,denominator),appliedTariff:y.appliedTariff,billedRevenue,collectedRevenue,coverage:div(collectedRevenue,opex),
      cashGap:known(requiredRevenue)&&known(collectedRevenue)?Math.max(0,requiredRevenue-collectedRevenue):null,cashSurplus:surplus,closingCash:cash};
  });
}
export function calculate(x:TariffInputs):Result {
  validateInputs(x);
  const warnings=new Set<string>(["Indicative average cash recovery—not regulatory approval or proof of affordability. All ratios use proportions (0–1)."]);
  if(x.projects===null)warnings.add("Investment programme is unconfirmed. Enter projects or explicitly confirm no investment.");
  if(x.priorReserve===null)warnings.add("Prior required reserve is unknown; first-year reserve funding cannot be established.");
  const without=forecast(x,new Set(),warnings),withRows=forecast(x,new Set(["collection","nrw","om"]),warnings);
  const isolated=["collection","nrw","om"].map(k=>forecast(x,new Set([k]),new Set<string>()));
  return {engineVersion:ENGINE_VERSION,currency:x.currency,without,with:withRows,
    effects:without.map((r,i)=>({year:r.year,collectionTariff:minus(r.requiredTariff,isolated[0][i].requiredTariff),
      nrwTariff:minus(r.requiredTariff,isolated[1][i].requiredTariff),omTariff:minus(r.requiredTariff,isolated[2][i].requiredTariff),
      combinedTariff:minus(r.requiredTariff,withRows[i].requiredTariff),netBenefit:minus(withRows[i].cashSurplus,r.cashSurplus)})),
    bills:[10,20,30].map(volume=>({volume,current:bill(x.currentSchedule,volume),proposed:bill(x.proposedSchedule,volume),incomeShare:div(bill(x.proposedSchedule,volume),x.monthlyIncome)})),
    warnings:[...warnings],complete:withRows.every(r=>r.requiredTariff!==null&&r.closingCash!==null&&r.cashGap!==null)};
}
