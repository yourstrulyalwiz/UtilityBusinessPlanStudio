import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {blankInputs,calculate,ENGINE_VERSION} from "@workspace/tariff-engine";
import {generateOutput} from "./lib/outputs";
import {integrateTariff,type FrozenTariff} from "./lib/outputs/tariff-model";
import {buildModel} from "./lib/outputs/model";
import {moduleDefinitions} from "./lib/module-definitions";
const exec=promisify(execFile);
const inputs=blankInputs(2030,2032,"PHP");
inputs.projects=[];inputs.openingCash=0;inputs.priorReserve=0;inputs.reserveMonths=0;
inputs.years=inputs.years.map(y=>({...y,connections:100,consumption:10,nrw:0.2,collection:0.8,opex:120000,appliedTariff:15,otherReceipts:0}));
Object.assign(inputs.interventions.collection,{enabled:true,target:0.95});
const results=calculate(inputs);
const run:FrozenTariff={id:"frozen-verification-run",scenarioCode:"SC-BASE",engineVersion:ENGINE_VERSION,createdAt:"2026-10-22T00:00:00Z",inputs,results,reference:[],inputHash:"verified-input-hash",sourceHash:"verified-source-hash"};
const workflow={kind:"user",context:{},source:"Explicit hypothetical test inputs",utilityName:"Tariff regression utility",
  scenarios:[{code:"SC-BASE",name:"Base",type:"base",is_primary:true}],
  modules:moduleDefinitions.map(m=>({...m,status:"in_progress",data:{},feedback:""}))};
const utility={name:"Tariff regression utility",shortName:"TEST",countryName:"Philippines",serviceArea:"Test",currency:"PHP"};
const scenario=workflow.scenarios[0];
test("report model uses exactly the frozen scenario and never substitutes another",()=>{
  const m=integrateTariff(buildModel({workflow,utility,scenario,version:1,author:"Test",date:"2026-10-22"}),run);
  assert.equal(m.tariff.chart?.series[1].values[0],results.with[0].requiredTariff);
  assert.ok(m.annexes.some(a=>a.id==="tariff-simulation"));
  assert.throws(()=>integrateTariff({...m,scenario:{...m.scenario,code:"SC-AMBITIOUS"}},run),/do not match/);
});
test("actual Word, PDF and PowerPoint exports retain frozen run, annual figures and caveats",async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),"tariff-report-check-"));
  try{
    for(const format of ["docx","pdf","pptx"] as const){
      const out=await generateOutput({format,workflow,utility,scenario,version:1,author:"Test",date:"2026-10-22",tariffRun:run});
      const file=path.join(dir,`report.${format}`);await writeFile(file,out.buffer);
      const {stdout}=format==="pdf"?await exec("pdftotext",["-layout",file,"-"],{maxBuffer:10000000}):
        await exec("unzip",["-p",file,format==="docx"?"word/document.xml":"ppt/notesSlides/notesSlide*.xml"],{maxBuffer:10000000});
      assert.ok(stdout.includes(run.id),`${format}: missing run ID`);
      assert.ok(stdout.includes("studio-cash-1.0.0"),`${format}: missing engine`);
      assert.ok(stdout.includes("2030"),`${format}: missing annual year`);
      assert.ok(stdout.includes("12.5"),`${format}: missing without-intervention tariff`);
      assert.ok(stdout.includes("10.5263"),`${format}: missing collection-adjusted tariff`);
      assert.ok(stdout.includes("Not assessed"),`${format}: missing affordability caveat`);
      assert.ok(stdout.includes("verified-input-hash"),`${format}: missing provenance`);
    }
  }finally{await rm(dir,{recursive:true,force:true});}
});
