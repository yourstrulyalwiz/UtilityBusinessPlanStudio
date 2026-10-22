import {pgTable,uuid,text,jsonb,integer,timestamp,uniqueIndex} from "drizzle-orm/pg-core";
import {plans} from "./studio";
export const tariffSettings=pgTable("tariff_scenario_settings",{
  id:uuid("id").primaryKey().defaultRandom(),
  planId:uuid("plan_id").notNull().references(()=>plans.id,{onDelete:"cascade"}),
  scenarioCode:text("scenario_code").notNull(),
  inputs:jsonb("inputs").$type<Record<string,unknown>>().notNull(),
  version:integer("version").notNull().default(1),
  selectedRunId:uuid("selected_run_id"),
  updatedBy:uuid("updated_by").notNull(),
  updatedAt:timestamp("updated_at",{withTimezone:true}).notNull().defaultNow(),
},t=>[uniqueIndex("tariff_plan_scenario").on(t.planId,t.scenarioCode)]);
export const tariffRuns=pgTable("tariff_calculation_runs",{
  id:uuid("id").primaryKey().defaultRandom(),
  planId:uuid("plan_id").notNull().references(()=>plans.id,{onDelete:"cascade"}),
  scenarioCode:text("scenario_code").notNull(),
  inputVersion:integer("input_version").notNull(),
  inputHash:text("input_hash").notNull(),
  sourceHash:text("source_hash").notNull(),
  engineVersion:text("engine_version").notNull(),
  snapshot:jsonb("snapshot").$type<Record<string,unknown>>().notNull(),
  results:jsonb("results").$type<Record<string,unknown>>().notNull(),
  createdBy:uuid("created_by").notNull(),
  createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),
});
