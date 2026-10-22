/** Independent reconstruction of cached primitive workbook drivers, NOT expected-result lookup.
 * Source: Utility-Tariff-Simulator, workbookYear; original financial workbook reference (unvalidated).
 */
export interface ReferenceInputs {
  inflation:number|null;energyCost:number|null;workingCapitalMonths:number|null;
  observations:{metric:string;value:number|null;periodStart:string;quality:string}[];
  projects:{year:number;amount:number;usefulLife:number;grantPercent:number;equityPercent:number}[];
}
export function workbookYear(v:ReferenceInputs,year:number) {
  const driver=(metric:string)=>v.observations.find(o=>o.metric===metric&&Number(o.periodStart.slice(0,4))===year&&["Known","Estimated"].includes(o.quality))?.value??null;
  const connections=driver("legacy_connections"),dw=driver("legacy_deep_well"),pwsp=driver("legacy_pwsp"),bbwsp=driver("legacy_bbwsp"),price=driver("legacy_bulk_price");
  if([connections,dw,pwsp,bbwsp,price,v.inflation,v.energyCost,v.workingCapitalMonths].some(n=>n===null))return {year,workbookTariff:null,requiredRevenue:null,opex:null,depreciation:null,workbookVolume:null};
  const factor=(1+v.inflation!/100)**(year-2030);
  const salary=connections!*4/1000*19090*13*factor,power=bbwsp!*v.energyCost!*factor,chemicals=dw!*0.5*factor,bulk=bbwsp!*price!;
  const opex=(salary+power+chemicals+bulk)*1.05*1.1;
  const supported=v.projects.every(p=>p.grantPercent===100&&p.equityPercent===0);
  const depreciation=supported?v.projects.filter(p=>p.year<=year&&year<p.year+p.usefulLife).reduce((s,p)=>s+p.amount/p.usefulLife,0):null;
  const requiredRevenue=depreciation===null?null:opex+depreciation+opex*v.workingCapitalMonths!/12;
  const workbookVolume=dw!+pwsp!+bbwsp!;
  return {year,connections,opex,depreciation,requiredRevenue,workbookVolume,workbookTariff:requiredRevenue!==null&&workbookVolume>0?requiredRevenue/workbookVolume:null};
}
