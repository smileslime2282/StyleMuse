const nextConfig = {
 poweredByHeader:false,
 env:{NEXT_PUBLIC_STYLEMUSE_PUBLIC_PRELAUNCH:process.env.VERCEL_ENV==="production"?"true":"false"},
 images:{remotePatterns:[{protocol:"https",hostname:"images.pexels.com",pathname:"/photos/32349722/pexels-photo-32349722.jpeg"},{protocol:"https",hostname:"images.pexels.com",pathname:"/photos/4186422/pexels-photo-4186422.jpeg"}]},
 async headers(){return [{source:"/:path*",headers:[
 {key:"X-Content-Type-Options",value:"nosniff"},
 {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
 {key:"X-Frame-Options",value:"DENY"},
 {key:"Permissions-Policy",value:"camera=(self), microphone=(), geolocation=()"},
 {key:"Content-Security-Policy",value:"frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' https://checkout.stripe.com https://billing.stripe.com"}
 ]}, {source:"/api/:path*",headers:[{key:"Cache-Control",value:"no-store"}]}, ...(process.env.VERCEL_ENV==="preview"?[{source:"/:path*",headers:[{key:"X-Robots-Tag",value:"noindex, nofollow"}]}]:[])];}
}; export default nextConfig;
