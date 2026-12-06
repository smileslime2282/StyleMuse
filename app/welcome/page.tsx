import Link from "next/link";
export const dynamic="force-dynamic";
export default function Welcome(){return <main className="pricingPage"><section className="pricingHero"><span className="eyebrow">STYLEMUSE · SANDBOX</span><h1>Welcome to StyleMuse.</h1><p>This is the sandbox checkout return page. A visit here is not proof of payment. Test payments do not activate AI credits until server-side subscription verification is implemented.</p><Link className="primary planCta" href="/account">My account</Link><Link className="secondary" href="/pricing">Back to plans</Link></section></main>;}
