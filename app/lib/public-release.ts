// Public informational release only. Separate from the protected sandbox.
export function isPublicPrelaunch(env:Record<string,string|undefined>=process.env){return env.VERCEL_ENV==="production";}
// This lock must be changed in a reviewed commercial release. No environment flag bypasses it.
