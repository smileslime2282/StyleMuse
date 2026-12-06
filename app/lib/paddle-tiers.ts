export interface Tier {
 name:"Starter"|"Pro"|"Advanced";
 description:string;
 features:string[];
 priceId:{month:string;year:string};
}
