import type {MetadataRoute} from "next";
export default function robots():MetadataRoute.Robots{
 return process.env.VERCEL_ENV==="production"?{rules:{userAgent:"*",allow:"/",disallow:["/api/","/account","/looks","/checkout","/welcome","/admin"]},sitemap:"https://getstylemuse.app/sitemap.xml"}:{rules:{userAgent:"*",disallow:"/"}};
}
