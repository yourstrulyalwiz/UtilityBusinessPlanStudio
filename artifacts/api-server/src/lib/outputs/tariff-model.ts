import type {TariffInputs,Result} from "@workspace/tariff-engine";
import type {Model,Chart,Fig,Tbl} from "./model";
export interface FrozenTariff {
  id:string;scenarioCode:string;engineVersion:string;createdAt:string;inputs:TariffInputs;results:Result;
  reference:{year:number;workbookTariff:number|null;[key:string]:unknown}[];inputHash:string;sourceHash:string;
}
const n=(v:number|null|undefined)=>v==null?"Not assessed":v.toLocaleString("en-US",{maximumFractionDigits:4});
export function integrateTariff(m:Model,run?:FrozenTariff|null):Model{
  if(!run){
    m.sections[5].notes.push("No reviewed tariff simulation run selected. Any supplied tariff figures are source references, not calculated cash-recovery results.");
    return m;
  }
  if(run.scenarioCode!==m.scenario.code)throw new Error("Tariff run and export scenario do not match.");
  const r=run.results,rows=r.with,base=r.without,c=r.currency;
  if(m.period.end==="Data needed")m.period={start:String(rows[0].year),end:String(rows.at(-1)!.year),label:`${rows[0].year}–${rows.at(-1)!.year}`};
  const source=`Frozen tariff run ${run.id} · ${run.engineVersion} · ${run.createdAt}`;
  const chart:Chart={kind:"line",title:"Indicative cash-recovery required tariff",labels:rows.map(y=>String(y.year)),unit:`${c}/m³`,source,series:[
    {name:"Without interventions",values:base.map(y=>y.requiredTariff),color:"4A5770"},
    {name:"With interventions",values:rows.map(y=>y.requiredTariff),color:"127A80"},
  ]};
  const figures:Fig[]=[
    {label:`${rows[0].year} required average tariff`,value:n(rows[0].requiredTariff),unit:`${c}/m³`,conf:"Calculated"},
    {label:"O&M break-even tariff",value:n(rows[0].omTariff),unit:`${c}/m³`,conf:"Calculated"},
    {label:"Applied average tariff",value:n(rows[0].appliedTariff),unit:`${c}/m³`,conf:"Estimated"},
  ];
  const notes=[source,"Reviewed for this business plan; not regulatory tariff approval. Current/proposed schedules remain separate from equivalent average rates.",
    "NRW uses fixed-demand avoided-production-cost mode. Standalone effects are not additive; combined effects are recalculated.",
    ...r.warnings];
  const annual:Tbl={title:`Annual cash recovery (${c}; volumes m³)`,head:["Year","Required /m³","Applied /m³","OPEX","Collected","Cash gap"],source,
    rows:rows.map(y=>[String(y.year),n(y.requiredTariff),n(y.appliedTariff),n(y.opex),n(y.collectedRevenue),n(y.cashGap)])};
  const sec=m.sections[5];
  // Preserve old module/reference content in an annex, not as the computed model result.
  m.annexes.push({id:"tariff-source",title:"Original tariff source material (unvalidated)",tables:sec.visual.table?[sec.visual.table]:[],lines:[...sec.bullets,...sec.notes]});
  sec.keyMessage="Reviewed frozen simulation: annual indicative cash recovery, with and without operational interventions.";
  sec.figures=figures;sec.visual={charts:[chart],table:annual};sec.bullets=notes.slice(0,3);sec.notes=notes.slice(3);sec.sources=[source];sec.hasData=true;sec.conf=["Calculated","Estimated"];
  m.tariff={figures,chart,bills:null,notes,hasData:true};
  m.sections[4].notes.push(`Financial simulation reconciled separately in M6 using ${source}. Source financial projections are retained, not overwritten.`);
  m.sections[6].notes.push(`Simulated KPI pathways from run ${run.id}; these are not actual or verified outcomes. Manual M7 targets remain unchanged.`);
  m.sections[7].notes.push(source,`Input hash ${run.inputHash}; source hash ${run.sourceHash}.`);
  m.summary.messages.push(`Tariff analysis uses reviewed ${m.scenario.name} simulation run ${run.id}.`);
  m.scenario.note+=` Tariff simulation is separately computed for this scenario using frozen run ${run.id}; other source forecasts retain their own availability flags.`;
  m.missing=m.missing.filter(x=>x.module!==6);
  const table=(title:string,head:string[],data:string[][]):Tbl=>({title,head,rows:data,source});
  m.annexes.push({id:"tariff-simulation",title:"Frozen tariff simulation, financing and evidence",lines:[
    source,`Scenario ${m.scenario.name} (${run.scenarioCode}); ${rows[0].year}–${rows.at(-1)!.year}; currency ${c}.`,
    `Input hash ${run.inputHash}; source hash ${run.sourceHash}.`,
    `OPEX mode ${run.inputs.opexMode}; opening cash ${n(run.inputs.openingCash)}; prior reserve ${n(run.inputs.priorReserve)}; reserve months ${n(run.inputs.reserveMonths)}.`,
    ...notes,run.inputs.notes,
    ...Object.entries(run.inputs.interventions).map(([name,i])=>`${name}: ${i.enabled?"enabled":"disabled"}; target ${n(i.target)}; start ${i.startYear}; ramp ${i.rampYears}; CAPEX ${n(i.capex)}; annual OPEX ${n(i.annualOpex)}; action ${i.actionId||"unlinked"}.`),
    ...run.inputs.evidence.map(e=>`${e.field}: ${e.quality}; ${e.source}; ${e.period}; ${e.scope}; ${e.note}`),
  ],tables:[
    annual,
    table("Before/after interventions",["Year","BAU tariff","With tariff","BAU OPEX","With OPEX","Net cash effect"],rows.map((y,i)=>[String(y.year),n(base[i].requiredTariff),n(y.requiredTariff),n(base[i].opex),n(y.opex),n(r.effects[i].netBenefit)])),
    table("Investment funding and cash",["Year","CAPEX","Grants","Loan draws","Debt service","Closing cash"],rows.map(y=>[String(y.year),n(y.capex),n(y.grants),n(y.loanDraw),n(y.debtService),n(y.closingCash)])),
    table("Cash requirement reconciliation",["Year","Equity","Other receipts","Reserve","Revenue needed","Cash surplus"],rows.map((y,i)=>[String(y.year),n(y.equity),n(run.inputs.years[i].otherReceipts),n(y.requiredReserve),n(y.requiredRevenue),n(y.cashSurplus)])),
    table("Annual demand and collection assumptions",["Year","Connections","Monthly m³/connection","NRW fraction","Collection fraction","Capacity m³"],run.inputs.years.map(y=>[String(y.year),n(y.connections),n(y.consumption),n(y.nrw),n(y.collection),n(y.capacity)])),
    table("Annual cost assumptions",["Year","Total OPEX","Fixed OPEX","Variable cost/m³","Variable share","Savings-eligible share"],run.inputs.years.map(y=>[String(y.year),n(y.opex),n(y.fixedOpex),n(y.variableCostPerM3),n(y.variableShare),n(y.savingsEligibleShare)])),
    table("Simulated pathways — not actuals",["Year","Connections","NRW fraction","Collection fraction","Billed m³","O&M coverage"],rows.map(y=>[String(y.year),n(y.connections),n(y.nrw),n(y.collection),n(y.billedVolume),n(y.coverage)])),
    table("Household bill comparison",["Monthly m³","Current bill","Proposed bill","Income share"],r.bills.map(b=>[String(b.volume),n(b.current),n(b.proposed),b.incomeShare===null?"Not assessed":`${n(b.incomeShare*100)}%`])),
    table("Original financial workbook reference (unvalidated)",["Year","Reference tariff /m³"],run.reference.map(y=>[String(y.year),n(y.workbookTariff)])),
    table("Project funding tranches",["Project / linked action","Owner","Year","Expenditure","Grant / loan / equity","Commissioned"],(run.inputs.projects??[]).flatMap(p=>p.tranches.map(t=>[`${p.name} / ${p.actionId||"none"}`,p.owner,String(t.year),n(t.amount),`${n(t.grant)} / ${n(t.loan)} / ${n(t.equity)}`,String(p.commissioningYear)]))),
  ]});
  return m;
}
