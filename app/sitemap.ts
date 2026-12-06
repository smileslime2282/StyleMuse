import type {MetadataRoute} from "next";
export default function sitemap():MetadataRoute.Sitemap{
 return ["","/pricing","/privacy","/terms","/refunds","/contact","/faq"].map(path=>({url:"https://getstylemuse.app"+path,changeFrequency:"monthly",priority:path?0.6:1}));
}
