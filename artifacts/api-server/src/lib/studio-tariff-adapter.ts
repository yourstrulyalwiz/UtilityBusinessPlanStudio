import {blankInputs,known,workbookYear,type TariffInputs,type Schedule} from "@workspace/tariff-engine";
import reference from "./tariff-reference-inputs.json";
type Obj=Record<string,any>;
const obj=(v:unknown):Obj=>v&&typeof v==="object"&&!Array.isArray(v)?v as Obj:{};
const val=(v:unknown)=>known(v)?v:null;
const schedule=(s:Obj):Schedule|null=>known(s.minimum_charge_php)&&Array.isArray(s.blocks_php_m3)?{
  minimumVolume:s.minimum_m3??10,minimumCharge:s.minimum_charge_php,chargeAtZero:true,
  blocks:s.blocks_php_m3.map((b:any[])=>({upTo:b[1],rate:b[2]})),
}:null;
export function adaptTariff(wf:{modules:{number:number;data:unknown}[];kind:string},currency:string,planYear:number,code:string) {
  const module=(n:number)=>obj(wf.modules.find(m=>m.number===n)?.data);
  const m1=module(1),m4=module(4),m5=module(5),m6=module(6);
  // Only explicitly matched scenario data or the primary source plan case may prepopulate forecasts.
  const own=obj(obj(m5.scenarios)[code]);
  const financial=Object.keys(own).length?own:code==="SC-BASE"?obj(m5.business_plan??m5.Improvement):{};
  const series=obj(financial.opex_php),assumptions:Array<Obj>=Array.isArray(financial.assumptions)?financial.assumptions:[];
  const years=[...Object.keys(series).map(Number),...assumptions.map(a=>a.year)].filter(Number.isInteger).sort((a,b)=>a-b);
  const start=years[0]??planYear,end=years.at(-1)??start+4;
  const inputs=blankInputs(start,end,currency);
  const diagnostics=[
    "Forecast overrides are scenario assumptions, not replacements for M1/M4/M5 source data.",
    "Historical M1 observations are not extrapolated automatically; confirm periods, utility scope and forecast demand.",
    "M4/M5 capital schedules must be reconciled, not added together. Financing/commissioning and opening balances require confirmation.",
    "An equivalent average tariff is not a residential bill. No affordability assessment without compatible household income.",
  ];
  const evidence=(field:string,source:string,note:string)=>inputs.evidence.push({field,source,period:`${start}–${end}`,scope:"Utility planning case",quality:"supplied_projection",note});
  for(const y of inputs.years){
    y.opex=val(series[y.year]);
    const a=assumptions.find(a=>a.year===y.year);
    if(a){
      y.connections=val(a.connections_water);y.consumption=known(a.avg_consumption_m3_per_conn_yr)?a.avg_consumption_m3_per_conn_yr/12:null;
      y.nrw=val(a.nrw);y.collection=val(a.collection_rate);
      // Water-only rate cannot silently recover combined water/sewer costs.
      y.appliedTariff=val(a.tariff_water_usd_m3);
    }
  }
  if(Object.keys(series).length)evidence("years.opex","M5.business_plan.opex_php","Nominal annual source totals; no second inflation or additional power/bulk-water costs.");
  if(assumptions.length){
    evidence("years.connections/consumption/nrw/collection/appliedTariff","M5 scenario assumptions","Annual consumption divided by 12; ratio fields already proportions. Water-only applied rate, not combined sewer revenue.");
    diagnostics.push("Fictional M5 P&L includes sewer income and bad-debt accounting costs: confirm a cash OPEX allocation and other cash receipts; total accounting expenses are not automatically used as cash OPEX.");
  }
  inputs.reserveMonths=val(financial.working_capital_months);
  inputs.currentSchedule=schedule(obj(m6.current_tariff));
  if(inputs.currentSchedule)evidence("currentSchedule","M6.current_tariff","Source minimum and marginal blocks preserved; zero-consumption minimum-charge convention needs confirmation.");
  if(code==="SC-BASE"){
    inputs.proposedSchedule=schedule(obj(obj(m6.proposed_tariff).y2030_2034));
    if(inputs.proposedSchedule)evidence("proposedSchedule","M6.proposed_tariff.y2030_2034","2030–34 schedule only; later-period schedule retained in source data and must be selected explicitly for that comparison.");
  }
  if(!Object.keys(financial).length)diagnostics.push("No independently matched financial source for this scenario. Enter explicit assumptions; Base results are not reused.");
  const m4Totals:Record<string,number>={};
  for(const a of Array.isArray(m4.actions)?m4.actions:[])for(const [year,n] of Object.entries({...obj(a.capex_by_year_php??a.capex_by_year),...obj(a.later_capex_php)}))if(known(n))m4Totals[year]=(m4Totals[year]??0)+n;
  const m5Totals=obj(financial.capex_by_year_php);
  for(const year of new Set([...Object.keys(m4Totals),...Object.keys(m5Totals)]))
    diagnostics.push(`CAPEX ${year}: M4 actions ${m4Totals[year]??"unknown"}; M5 total ${m5Totals[year]??"unknown"} ${currency}. Reconcile project scope; neither total is automatically added to the other.`);
  inputs.notes="Confirm missing inputs and record evidence for every override. Empty projects means explicitly confirmed no investment; null means unconfirmed.";
  return {inputs,diagnostics,sourceData:{M1:m1,M4:m4,M5:m5,M6:m6}};
}
export function tariffReference(name:string,country:string){
  if(country!=="PHL"||!/tagbilaran/i.test(name))return [];
  return Array.from({length:10},(_,i)=>({...workbookYear(reference.inputs,2030+i),
    label:"Original financial workbook reference (unvalidated)",
    source:"Supplied original Tagbilaran workbook primitive drivers; mixed provider boundaries, NOT utility sales",
  }));
}
