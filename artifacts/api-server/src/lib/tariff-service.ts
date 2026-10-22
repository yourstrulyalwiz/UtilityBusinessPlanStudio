import {createHash} from "node:crypto";
import {db,plans,planModules,tariffSettings,tariffRuns,type StudioPerson} from "@workspace/db";
import {eq,desc,and,inArray} from "drizzle-orm";
import {calculate,ENGINE_VERSION,type TariffInputs,type Result} from "@workspace/tariff-engine";
import {moduleWorkflow} from "./module-workflow";
import {accessibleUtility,HttpError,type Tx} from "./studio";
import {adaptTariff,tariffReference} from "./studio-tariff-adapter";
export const canonical=(v:unknown):string=>Array.isArray(v)?`[${v.map(canonical).join(",")}]`:v!==null&&typeof v==="object"?`{${Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>JSON.stringify(k)+":"+canonical(x)).join(",")}}`:JSON.stringify(v);
export const hash=(v:unknown)=>createHash("sha256").update(canonical(v)).digest("hex");
export function parseInputs(v:unknown):TariffInputs {
  try{
    if(JSON.stringify(v).length>200000)throw new Error("Inputs exceed 200 KB.");
    const x=v as TariffInputs;calculate(x);return x;
  }catch(e){throw new HttpError(400,e instanceof Error?e.message:"Invalid tariff inputs.");}
}
export async function tariffContext(p:StudioPerson,id:string,tx?:Tx){
  const database=tx??db;
  const [plan]=await database.select().from(plans).where(eq(plans.id,id));
  if(!plan)throw new HttpError(404,"Plan not found.");
  const utility=await accessibleUtility(p,plan.utilityId);
  const wf=await moduleWorkflow(p,id);
  const sourceHash=hash({currency:plan.currency,scenarios:wf.scenarios,modules:wf.modules.filter(m=>[1,4,5,6].includes(m.number)).map(m=>({number:m.number,data:m.data}))});
  const settings=await database.select().from(tariffSettings).where(eq(tariffSettings.planId,id));
  const runs=await database.select().from(tariffRuns).where(eq(tariffRuns.planId,id)).orderBy(desc(tariffRuns.createdAt));
  const locked=wf.modules.some(m=>[6,8].includes(m.number)&&["approved","ready_for_review"].includes(m.status));
  return {plan,utility,wf,sourceHash,settings,runs,locked};
}
export async function tariffStudio(p:StudioPerson,id:string){
  const c=await tariffContext(p,id);
  const scenarios=(c.wf.scenarios as {code:string;name:string}[]).map(s=>{
    const setting=c.settings.find(x=>x.scenarioCode===s.code);
    return {code:s.code,name:s.name,version:setting?.version??0,inputs:setting?.inputs??adaptTariff(c.wf,c.plan.currency,c.plan.planYear,s.code).inputs,selectedRunId:setting?.selectedRunId??null};
  });
  const source=adaptTariff(c.wf,c.plan.currency,c.plan.planYear,"SC-BASE");
  return {scenarios,sourceHash:c.sourceHash,canEdit:c.wf.canEdit,canReview:c.wf.canReview,locked:c.locked,
    reference:tariffReference(c.utility.name,c.utility.countryIso3),diagnostics:source.diagnostics,sourceData:{...source.sourceData,
      scenarioDefaults:Object.fromEntries(scenarios.map(s=>[s.code,adaptTariff(c.wf,c.plan.currency,c.plan.planYear,s.code).inputs]))},
    runs:c.runs.map(r=>({id:r.id,scenarioCode:r.scenarioCode,createdAt:r.createdAt.toISOString(),engineVersion:r.engineVersion,
      stale:r.sourceHash!==c.sourceHash||r.engineVersion!==ENGINE_VERSION||r.inputHash!==hash(c.settings.find(s=>s.scenarioCode===r.scenarioCode)?.inputs),
      selected:c.settings.some(s=>s.selectedRunId===r.id),inputs:r.snapshot.inputs,results:r.results})),
  };
}
export function writable(c:Awaited<ReturnType<typeof tariffContext>>){
  if(!c.wf.canEdit)throw new HttpError(403,"Only assigned editors, TTLs and administrators can change tariff settings.");
  if(c.locked)throw new HttpError(409,"Return or reopen M6/M8 before changing the tariff model or selected run.");
}
export async function touchTariff(tx:Tx,id:string){
  await tx.update(plans).set({updatedAt:new Date()}).where(eq(plans.id,id));
  // Invalidate clients' optimistic module tokens without replacing source data or review state.
  await tx.update(planModules).set({updatedAt:new Date()}).where(and(eq(planModules.planId,id),inArray(planModules.number,[6,8])));
}
export async function selectedTariff(p:StudioPerson,id:string,code:string,tx?:Tx){
  const c=await tariffContext(p,id,tx),s=c.settings.find(s=>s.scenarioCode===code);
  if(!s)return null; // Legacy reports remain possible but explicitly lack a simulation.
  const r=c.runs.find(r=>r.id===s.selectedRunId&&r.scenarioCode===code);
  if(!r)throw new HttpError(409,"Review and select a saved tariff run for this scenario in M6 before exporting.");
  if(r.sourceHash!==c.sourceHash||r.inputHash!==hash(s.inputs)||r.engineVersion!==ENGINE_VERSION)throw new HttpError(409,"Selected tariff run is stale. Recalculate and review it before exporting.");
  return {id:r.id,scenarioCode:r.scenarioCode,engineVersion:r.engineVersion,createdAt:r.createdAt.toISOString(),
    inputs:r.snapshot.inputs as unknown as TariffInputs,results:r.results as unknown as Result,
    reference:r.snapshot.reference as ReturnType<typeof tariffReference>,sourceHash:r.sourceHash,inputHash:r.inputHash};
}
