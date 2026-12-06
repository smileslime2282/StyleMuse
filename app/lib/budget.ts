export const dailyCeiling={analysis:100,image:20,chat:200} as const;
export type AiFeature=keyof typeof dailyCeiling;
const integer=(s:string|undefined,fallback:number,max:number)=>s===undefined||s===""?fallback:/^\d{1,8}$/.test(s)?Math.min(Number(s),max):0;
export function aiBudget(env:Record<string,string|undefined>=process.env){
 const paused=env.STYLEMUSE_AI_PAUSED==="true"||!!env.STYLEMUSE_AI_PAUSED&&env.STYLEMUSE_AI_PAUSED!=="false";
 return Object.fromEntries((Object.keys(dailyCeiling) as AiFeature[]).map(feature=>{
  const daily=integer(env["STYLEMUSE_DAILY_"+feature.toUpperCase()+"_LIMIT"],dailyCeiling[feature],dailyCeiling[feature]);
  const monthly=integer(env["STYLEMUSE_MONTHLY_"+feature.toUpperCase()+"_LIMIT"],daily*31,daily*31);
  return [feature,{daily:paused?0:daily,monthly:paused?0:monthly}];
 })) as Record<AiFeature,{daily:number;monthly:number}>;
}
