import {Router} from "express";
import {db,plans,tariffSettings,tariffRuns} from "@workspace/db";
import {and,eq} from "drizzle-orm";
import {z} from "zod/v4";
import {calculate,ENGINE_VERSION} from "@workspace/tariff-engine";
import {actor,uuid,HttpError,writeAudit} from "../lib/studio";
import {tariffContext,tariffStudio,parseInputs,writable,hash,touchTariff} from "../lib/tariff-service";
import {tariffReference} from "../lib/studio-tariff-adapter";
const router=Router();
const base=z.object({scenarioCode:z.enum(["SC-CONSERVATIVE","SC-BASE","SC-AMBITIOUS"]),version:z.number().int().min(0),sourceHash:z.string().length(64)});
router.get("/plans/:id/tariff",async(req,res)=>res.json(await tariffStudio(await actor(req),uuid(req.params.id))));
router.post("/plans/:id/tariff/preview",async(req,res)=>{
  const p=await actor(req),id=uuid(req.params.id),input=base.extend({inputs:z.unknown()}).parse(req.body);
  const c=await tariffContext(p,id);
  if(c.sourceHash!==input.sourceHash)throw new HttpError(409,"Source modules changed. Reload before previewing.");
  res.json(calculate(parseInputs(input.inputs))); // No writes, including for viewers.
});
router.put("/plans/:id/tariff/settings",async(req,res)=>{
  const p=await actor(req,["admin","ttl","editor"]),id=uuid(req.params.id),input=base.extend({inputs:z.unknown()}).parse(req.body);
  const inputs=parseInputs(input.inputs);
  await db.transaction(async tx=>{
    await tx.select().from(plans).where(eq(plans.id,id)).for("update");
    const c=await tariffContext(p,id,tx);writable(c);
    if(inputs.currency!==c.plan.currency)throw new HttpError(400,"Use the plan currency; currency conversion must be reconciled in the financial source first.");
    const current=c.settings.find(s=>s.scenarioCode===input.scenarioCode);
    if(c.sourceHash!==input.sourceHash||(current?.version??0)!==input.version)throw new HttpError(409,"Source or scenario settings changed in another session. Reload before saving.");
    if(!(c.wf.scenarios as {code:string}[]).some(s=>s.code===input.scenarioCode))throw new HttpError(400,"Unknown plan scenario.");
    const values={inputs:inputs as unknown as Record<string,unknown>,version:input.version+1,updatedBy:p.id,updatedAt:new Date()};
    if(current)await tx.update(tariffSettings).set(values).where(eq(tariffSettings.id,current.id));
    else await tx.insert(tariffSettings).values({...values,planId:id,scenarioCode:input.scenarioCode});
    await touchTariff(tx,id);
    await writeAudit(tx,p,"Saved tariff assumptions","plan",id,{scenario:input.scenarioCode,version:values.version},c.utility.id);
  });
  res.json(await tariffStudio(p,id));
});
router.post("/plans/:id/tariff/runs",async(req,res)=>{
  const p=await actor(req,["admin","ttl","editor"]),id=uuid(req.params.id),input=base.parse(req.body);
  await db.transaction(async tx=>{
    await tx.select().from(plans).where(eq(plans.id,id)).for("update");
    const c=await tariffContext(p,id,tx);writable(c);
    const s=c.settings.find(s=>s.scenarioCode===input.scenarioCode);
    if(!s||s.version!==input.version||c.sourceHash!==input.sourceHash)throw new HttpError(409,"Save current assumptions and reload changed source data before running.");
    const inputs=parseInputs(s.inputs),results=calculate(inputs);
    const [run]=await tx.insert(tariffRuns).values({planId:id,scenarioCode:input.scenarioCode,inputVersion:s.version,inputHash:hash(inputs),sourceHash:c.sourceHash,
      engineVersion:ENGINE_VERSION,snapshot:{inputs,sourceData:c.wf.modules.filter(m=>[1,4,5,6].includes(m.number)),reference:tariffReference(c.utility.name,c.utility.countryIso3)},
      results:results as unknown as Record<string,unknown>,createdBy:p.id}).returning();
    await writeAudit(tx,p,"Calculated immutable tariff run","plan",id,{runId:run.id,scenario:input.scenarioCode},c.utility.id);
  });
  res.json(await tariffStudio(p,id));
});
router.post("/plans/:id/tariff/select",async(req,res)=>{
  const p=await actor(req,["admin","ttl"]),id=uuid(req.params.id),input=z.object({runId:z.string().uuid(),version:z.number().int()}).parse(req.body);
  await db.transaction(async tx=>{
    await tx.select().from(plans).where(eq(plans.id,id)).for("update");
    const c=await tariffContext(p,id,tx);writable(c);
    if(!c.wf.canReview)throw new HttpError(403,"Only the responsible TTL or administrator may review and select a run.");
    const r=c.runs.find(r=>r.id===input.runId),s=c.settings.find(s=>s.scenarioCode===r?.scenarioCode);
    if(!r||!s)throw new HttpError(404,"Run not found in this plan.");
    if(s.version!==input.version||r.sourceHash!==c.sourceHash||r.inputHash!==hash(s.inputs)||r.engineVersion!==ENGINE_VERSION)throw new HttpError(409,"This run is stale. Recalculate current inputs before review.");
    if(r.results.complete!==true)throw new HttpError(400,"Complete required tariff, revenue and cash inputs before selecting a business-plan run.");
    await tx.update(tariffSettings).set({selectedRunId:r.id,version:s.version+1,updatedBy:p.id,updatedAt:new Date()}).where(and(eq(tariffSettings.planId,id),eq(tariffSettings.scenarioCode,r.scenarioCode)));
    await touchTariff(tx,id);
    await writeAudit(tx,p,"Reviewed and selected tariff run","plan",id,{runId:r.id,scenario:r.scenarioCode},c.utility.id);
  });
  res.json(await tariffStudio(p,id));
});
export default router;
