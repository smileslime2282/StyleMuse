export const hairPlanSchema={type:"object",additionalProperties:false,required:["hairstyle","summary","why","steps","tools","salon_request"],properties:{hairstyle:{type:"string"},summary:{type:"string"},why:{type:"string"},steps:{type:"array",items:{type:"string"}},tools:{type:"array",items:{type:"string"}},salon_request:{type:"string"}}};
export function validatedHairPlan(v:unknown){
 if(!v||typeof v!=="object"||Array.isArray(v))return null;
 const x=v as Record<string,unknown>,str=(v:unknown,max:number)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
 if(!str(x.hairstyle,300)||!str(x.summary,1800)||!str(x.why,1800)||!str(x.salon_request,1200))return null;
 const list=(v:unknown)=>Array.isArray(v)&&v.length>=1&&v.length<=10&&v.every(i=>str(i,600));
 if(!list(x.steps)||!list(x.tools))return null;
 return {hairstyle:(x.hairstyle as string).trim(),summary:(x.summary as string).trim(),why:(x.why as string).trim(),steps:(x.steps as string[]).map(i=>i.trim()),tools:(x.tools as string[]).map(i=>i.trim()),salon_request:(x.salon_request as string).trim()};
}
