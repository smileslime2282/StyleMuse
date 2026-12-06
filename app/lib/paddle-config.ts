import "server-only";
// Sandbox only until a separate reviewed live release. Public price IDs are not credentials.
export const paddleSandboxPrices={starter:"pri_01m963mx9qr9ezn2w9svcynr3m",premium:"pri_01m9646zxkrcpft7yzpj30mer2"} as const;
export function paddleSandboxConfig(){
 const key=process.env.PADDLE_API_KEY;
 if(process.env.VERCEL_ENV!=="preview"||!key||!key.includes("_sdbx"))return null;
 return {key,base:"https://sandbox-api.paddle.com",prices:paddleSandboxPrices};
}
export function validPaddlePrice(p:any,plan:keyof typeof paddleSandboxPrices){
 return p?.id===paddleSandboxPrices[plan]&&p.status==="active"&&p.unit_price?.currency_code==="EUR"&&p.unit_price?.amount===(plan==="starter"?"199":"799")&&p.billing_cycle?.interval==="month"&&p.billing_cycle?.frequency===1&&p.tax_mode==="inclusive"&&p.quantity?.minimum===1&&p.quantity?.maximum===1&&!p.trial_period;
}
