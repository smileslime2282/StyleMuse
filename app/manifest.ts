import type {MetadataRoute} from "next";
export default function manifest():MetadataRoute.Manifest{
 return {name:"StyleMuse — AI Hair Studio",short_name:"StyleMuse",description:"Your personal AI hairstyle studio",start_url:"/",scope:"/",display:"standalone",background_color:"#fcf8f5",theme_color:"#29212a",icons:[{src:"/app-icon/192",sizes:"192x192",type:"image/png",purpose:"any"},{src:"/app-icon/512",sizes:"512x512",type:"image/png",purpose:"any"},{src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any"}]};
}
