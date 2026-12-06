const languages=["en","de","sr","es","fr","it","pt","nl","pl","tr","ar","hi","ja","ko","zh"];
export function validatedChatRequest(value:unknown){
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,unknown>,language=v.language===undefined?"en":v.language;
 if(typeof language!=="string"||!languages.includes(language)||!Array.isArray(v.messages)||v.messages.length<1||v.messages.length>12)return null;
 const messages:{role:"user"|"assistant";content:string}[]=[];
 for(const raw of v.messages){if(!raw||typeof raw!=="object"||!["user","assistant"].includes(raw.role)||typeof raw.content!=="string"||raw.content.length>1000||!raw.content.trim())return null;messages.push({role:raw.role,content:raw.content.trim()});}
 if(messages.at(-1)?.role!=="user")return null;
 let context:{hairstyle:string;summary:string}|null=null;
 if(v.context!==undefined&&v.context!==null){const c=v.context as Record<string,unknown>;if(!c||typeof c!=="object"||Array.isArray(c)||Object.keys(c).some(k=>!["hairstyle","summary"].includes(k))||typeof c.hairstyle!=="string"||!c.hairstyle.trim()||c.hairstyle.length>300||typeof c.summary!=="string"||c.summary.length>600)return null;context={hairstyle:c.hairstyle.trim(),summary:c.summary.trim()};}
 return {messages,language,context};
}
