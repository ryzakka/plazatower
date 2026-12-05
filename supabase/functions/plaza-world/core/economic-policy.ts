/** Public, bounded gameplay settings. Not credentials; only the server selects them. */
export const POLICY_FIELDS={purchasingPower:{secret:'PLAZA_PURCHASING_POWER',base:1,min:.5,max:3},constructionCost:{secret:'PLAZA_CONSTRUCTION_COST',base:1,min:.5,max:2},operatingCost:{secret:'PLAZA_OPERATING_COST',base:1,min:.5,max:2},serviceCapacity:{secret:'PLAZA_SERVICE_CAPACITY',base:1,min:.5,max:2},populationGrowth:{secret:'PLAZA_POPULATION_GROWTH',base:.14,min:.01,max:.5},taxRate:{secret:'PLAZA_TAX_RATE',base:.1,min:0,max:.3}} as const;
export type EconomicPolicy=Record<keyof typeof POLICY_FIELDS,number>;
export const DEFAULT_POLICY:Readonly<EconomicPolicy>={purchasingPower:1,constructionCost:1,operatingCost:1,serviceCapacity:1,populationGrowth:.14,taxRate:.1};
/** Invalid, empty or out-of-range fields use the original rules, independently. */
export function readEconomicPolicy(get:(name:string)=>string|undefined):EconomicPolicy{
 const out={...DEFAULT_POLICY};for(const k of Object.keys(POLICY_FIELDS) as (keyof EconomicPolicy)[]){const f=POLICY_FIELDS[k],raw=get(f.secret)?.trim();if(!raw||!/^\d+(?:\.\d+)?$/.test(raw))continue;const n=Number(raw);if(Number.isFinite(n)&&n>=f.min&&n<=f.max)out[k]=n;}return out;
}
export function localWorkerFee(factor=1){return Math.round(120*factor);}
