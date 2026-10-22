import test from "node:test";
import assert from "node:assert/strict";
import {calculate,blankInputs,workbookYear,bill,type TariffInputs} from "@workspace/tariff-engine";
import reference from "./lib/tariff-reference-inputs.json";
import {adaptTariff} from "./lib/studio-tariff-adapter";
import demo from "./lib/demo-option-b.json";
import {integrateTariff} from "./lib/outputs/tariff-model";
import {buildModel} from "./lib/outputs/model";
const near=(a:number|null,b:number,tolerance=1e-7)=>assert.ok(a!==null&&Math.abs(a-b)<tolerance,`${a} != ${b}`);
export function testInputs():TariffInputs{
  const x=blankInputs(2030,2032,"PHP");
  x.projects=[];x.openingCash=0;x.priorReserve=0;x.reserveMonths=0;
  x.years=x.years.map(y=>({...y,connections:100,consumption:10,nrw:0.2,collection:1,opex:120000,
    variableShare:0.5,savingsEligibleShare:0.5,appliedTariff:10,otherReceipts:0}));
  return x;
}
test("all ten original workbook reference rates are reconstructed from primitive drivers",()=>{
  const expected=[21.938467717258856,20.676556771652255,21.058412933653067,21.459499271708033,21.88063143830807,25.79474567792382,26.2508514210867,26.72920851124612,27.230702491669852,27.756239492749216];
  expected.forEach((v,i)=>near(workbookYear(reference.inputs,2030+i).workbookTariff,v));
  near(workbookYear(reference.inputs,2030).requiredRevenue,334499938.367,0.002);
  near(expected.slice(0,5).reduce((s,x)=>s+x,0)/5*10,214.02713626516058);
  near(expected.slice(5).reduce((s,x)=>s+x,0)/5*10,267.5234951893514);
  assert.notEqual(workbookYear({...reference.inputs,energyCost:20},2030).workbookTariff,expected[0]);
});
test("cash break-even and collection intervention are mathematically correct",()=>{
  const x=testInputs();near(calculate(x).without[0].requiredTariff,10);
  x.years.forEach(y=>y.collection=0.8);
  const i=x.interventions.collection;i.enabled=true;i.target=0.95;
  const r=calculate(x);near(r.without[0].requiredTariff,12.5);near(r.with[0].requiredTariff,120000/(12000*0.95));
  near((r.without[0].requiredTariff!-r.with[0].requiredTariff!)/r.without[0].requiredTariff!,1-0.8/0.95);
  assert.equal(r.with[0].opex,r.without[0].opex);assert.equal(r.with[0].billedVolume,r.without[0].billedVolume);
});
test("NRW reduces only eligible variable OPEX without extra sales",()=>{
  const x=testInputs();Object.assign(x.interventions.nrw,{enabled:true,target:0.1});
  const r=calculate(x);near(r.with[0].billedVolume,12000);near(r.with[0].opex,120000*(0.5+0.5*0.8/0.9));
  x.years[0].variableShare=null;assert.equal(calculate(x).with[0].opex,null);
});
test("capacity constrained NRW never credits both sales and avoided cost",()=>{
  const x=testInputs();x.years.forEach(y=>y.capacity=10000);
  Object.assign(x.interventions.nrw,{enabled:true,target:0.1});
  const r=calculate(x);near(r.with[0].billedVolume,8000);near(r.with[0].unmetDemand,4000);
});
test("O&M timing, ramp and implementation costs are included",()=>{
  const x=testInputs();Object.assign(x.interventions.om,{enabled:true,target:0.2,startYear:2031,rampYears:2,capex:1000,annualOpex:500});
  const r=calculate(x);near(r.with[0].opex,120000);near(r.with[1].opex,114500);near(r.with[2].opex,108500);near(r.with[1].capex,1000);
});
test("interventions combine end-to-end, not by adding standalone savings",()=>{
  const x=testInputs();Object.assign(x.interventions.nrw,{enabled:true,target:0.1});Object.assign(x.interventions.om,{enabled:true,target:0.2});
  const r=calculate(x);assert.notEqual(r.effects[0].combinedTariff,r.effects[0].nrwTariff!+r.effects[0].omTariff!);
  const swapped=structuredClone(x);swapped.interventions={om:x.interventions.om,nrw:x.interventions.nrw,collection:x.interventions.collection};
  assert.deepEqual(calculate(swapped),r);
});
test("annual totals do not receive a second inflation adjustment",()=>{
  const x=testInputs();x.years[1].opex=100000;x.years[2].opex=110000;
  assert.deepEqual(calculate(x).without.map(y=>y.opex),[120000,100000,110000]);
});
test("full grant CAPEX and depreciation are not double charged; tranche spending stays in its year",()=>{
  const x=testInputs();x.projects=[{id:"p",name:"P",actionId:"ACT-1",owner:"Utility",commissioningYear:2031,usefulLife:20,interest:0,term:10,grace:0,tranches:[
    {year:2029,amount:100000,grant:100000,loan:0,equity:0},{year:2031,amount:50000,grant:50000,loan:0,equity:0}]}];
  const r=calculate(x);near(r.without[0].capex,0);near(r.without[1].capex,50000);near(r.without[1].depreciation,7500);near(r.without[1].requiredTariff,10);
});
test("loan draw and interest-only grace then principal work independently",()=>{
  const x=testInputs();x.projects=[{id:"p",name:"P",actionId:"",owner:"",commissioningYear:2030,usefulLife:10,interest:0.1,term:2,grace:1,tranches:[
    {year:2030,amount:1000,grant:0,loan:1000,equity:0}]}];
  const r=calculate(x).without;near(r[0].debtService,100);near(r[1].debtService,600);near(r[2].debtService,550);
  near(r[0].requiredTariff,120100/12000);
});
test("reserve increments, not full reserves, enter the tariff requirement",()=>{
  const x=testInputs();x.reserveMonths=2;const r=calculate(x).without;
  near(r[0].requiredRevenue,140000);near(r[1].requiredRevenue,120000);near(r[0].closingCash,0);
  x.priorReserve=null;assert.equal(calculate(x).without[0].requiredTariff,null);
});
test("unknown, zero and invalid input values are distinct",()=>{
  const x=testInputs();x.years[0].collection=0;x.years[1].connections=0;x.years[2].opex=0;
  const r=calculate(x).without;assert.equal(r[0].requiredTariff,null);assert.equal(r[1].requiredTariff,null);near(r[2].requiredTariff,0);
  x.years[0].collection=-0.1;assert.throws(()=>calculate(x));
  x.years[0].collection=80;assert.throws(()=>calculate(x));
});
test("duplicate projects and linked implementation costs are rejected",()=>{
  const x=testInputs();const p={id:"ACT-1",actionId:"ACT-1",name:"Test",owner:"",commissioningYear:2030,usefulLife:10,interest:0,term:1,grace:0,tranches:[]};
  x.projects=[p,p];assert.throws(()=>calculate(x));
  x.projects=[p];Object.assign(x.interventions.om,{enabled:true,target:0.2,actionId:"ACT-1",capex:100});assert.throws(()=>calculate(x));
});
test("block bills and affordability never replace equivalent average tariff",()=>{
  const x=testInputs();x.currentSchedule={minimumVolume:10,minimumCharge:62,chargeAtZero:true,blocks:[{upTo:20,rate:7},{upTo:30,rate:8},{upTo:null,rate:11}]};
  near(bill(x.currentSchedule,10),62);near(bill(x.currentSchedule,20),132);near(bill(x.currentSchedule,30),212);
  assert.equal(calculate(x).bills[0].incomeShare,null);
});
test("blank utilities and alternative scenarios do not inherit Tagbilaran or Base",()=>{
  const blank=adaptTariff({kind:"user",modules:[]}, "USD",2026,"SC-BASE").inputs;
  assert.equal(blank.currency,"USD");assert.ok(blank.years.every(y=>y.opex===null&&y.collection===null));assert.equal(blank.projects,null);
  const modules=[1,4,5,6].map(number=>({number,data:(demo as any)[`module${number}`]}));
  const base=adaptTariff({kind:"fictional",modules},"USD",2026,"SC-BASE").inputs;
  near(base.years[0].collection,0.83);near(base.years[0].consumption,221.1/12);
  const ambitious=adaptTariff({kind:"fictional",modules},"USD",2026,"SC-AMBITIOUS").inputs;
  assert.equal(ambitious.years[0].collection,null);
});
