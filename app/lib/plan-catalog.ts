// Planned EUR base amounts in minor units; checkout must use verified provider prices.
export const planCatalog=[
 {name:"Starter",key:"starter",month:199,year:1990,analysis:1,image:1,chat:3,cloud:false},
 {name:"Pro",key:"premium",month:799,year:7990,analysis:30,image:8,chat:100,cloud:true},
 {name:"Advanced",key:"advanced",month:1499,year:8499,analysis:40,image:10,chat:120,cloud:true}
] as const;
export type PlanName=typeof planCatalog[number]["name"];
export const planByName=(name:PlanName)=>planCatalog.find(p=>p.name===name)!;
export function planFeatures(name:PlanName){const p=planByName(name);return [p.analysis+" AI hairstyle "+(p.analysis===1?"analysis":"analyses")+" per month",p.image+" realistic AI "+(p.image===1?"preview":"previews")+" per month",p.chat+" AI stylist messages per month",p.cloud?"Private cloud gallery (up to 10 looks)":"Save up to 3 looks on this device"];}
