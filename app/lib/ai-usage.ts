import "server-only";
// Numeric operational usage only. Never log photos, prompts, replies, emails, IDs, or credentials.
export function logAiUsage(feature:"analysis"|"image"|"chat",model:string,usage:unknown,quality?:string){
 if(!usage||typeof usage!=="object")return;
 const value=usage as Record<string,unknown>,numeric=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=100000000?v:undefined;
 const counts=(input:unknown)=>{if(!input||typeof input!=="object")return undefined;const o=input as Record<string,unknown>;return {text_tokens:numeric(o.text_tokens),image_tokens:numeric(o.image_tokens),cached_tokens:numeric(o.cached_tokens)};};
 console.info("[STYLEMUSE_AI_USAGE]",JSON.stringify({feature,model:/^[a-zA-Z0-9._-]{1,100}$/.test(model)?model:"other",quality:quality==="medium"||quality==="high"?quality:undefined,input_tokens:numeric(value.input_tokens),output_tokens:numeric(value.output_tokens),total_tokens:numeric(value.total_tokens),input_details:counts(value.input_tokens_details),output_details:counts(value.output_tokens_details)}));
}
