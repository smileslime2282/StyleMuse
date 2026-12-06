let refreshing:Promise<boolean>|null=null;
export async function renewSession(){
 if(refreshing)return refreshing;
 refreshing=fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"refresh"}),cache:"no-store"}).then(async r=>r.ok&&(await r.json()).ok===true).catch(()=>false).finally(()=>{refreshing=null});
 return refreshing;
}
export async function accountUser(){
 const read=async()=>{const r=await fetch("/api/account",{cache:"no-store"});if(!r.ok)throw Error("Account service unavailable.");return (await r.json()).user||null;};
 const u=await read();if(u)return u;
 return await renewSession()?read():null;
}
export async function authenticatedFetch(path:string,options:RequestInit){
 const r=await fetch(path,options);
 if(r.status===401&&await renewSession())return fetch(path,options);
 return r;
}
