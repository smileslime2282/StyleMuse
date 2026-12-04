import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "StyleMuse Premium — Your personal hair studio",
  description: "Explore StyleMuse Free and Premium plans. Personalized hairstyle ideas, virtual try-on and your hair journey in one place.",
};

const plans = [
  {
    name: "Free",
    price: "€0",
    cadence: "forever",
    description: "A simple way to discover your next look.",
    features: [
      "Personalized hairstyle analysis",
      "Hair profile and styling guidance",
      "At-home routine and salon request",
      "5 analyses / month",
      "1 AI preview / month",
      "10 AI Stylist messages / month",
      "Save up to 3 looks on this device",
    ],
    cta: "Start for free",
    href: "/#scanner",
    featured: false,
  },
  {
    name: "Premium",
    price: "€7.99",
    cadence: "per month · proposed launch price",
    description: "Your personal hair studio, whenever inspiration strikes.",
    features: [
      "30 analyses / month",
      "8 AI previews / month",
      "100 AI Stylist messages / month",
      "Save up to 10 looks on this device",
      "Private cloud gallery (up to 10 looks)",
      "Compare favorite looks",
    ],
    cta: "Premium access coming soon",
    href: "/#scanner",
    featured: true,
  },
];

export const dynamic = "force-dynamic";
export default function PricingPage() {
  const testCheckout = process.env.VERCEL_ENV === "preview" && Boolean(process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") && process.env.STRIPE_PRICE_ID);
  return (
    <main className="pricingPage">
      <header className="pricingNav">
        <Link className="brand" href="/">style<span>muse</span><i>.</i></Link>
        <Link href="/" className="pricingBack">← Back to StyleMuse</Link>
      </header>
      <section className="pricingHero">
        <span className="eyebrow">YOUR HAIR, YOUR RULES</span>
        <h1>Make every hair day<br/><em>feel like your day.</em></h1>
        <p>Start with a personal hair plan. Upgrade when you want more ways to explore, save and recreate your favorite looks.</p>
      </section>
      <section id="plans" className="planGrid">
        {plans.map((plan) => (
          <article className={plan.featured ? "planCard planFeatured" : "planCard"} key={plan.name}>
            {plan.featured && <span className="planPill">THE FULL STYLEMUSE EXPERIENCE</span>}
            <p className="planName">{plan.name}</p>
            <div className="planPrice">{plan.price}<small>{plan.cadence}</small></div>
            <p className="planDescription">{plan.description}</p>
            <ul>{plan.features.map((feature) => <li key={feature}><span>✦</span>{feature}</li>)}</ul>
            {plan.featured && testCheckout ? <form action="/api/checkout" method="post"><button className="primary planCta" type="submit">Test Premium checkout</button><p className="planNote">Sandbox only. Sign in first. Test subscriptions unlock test limits.</p></form> : <Link href={plan.href} className={plan.featured ? "primary planCta" : "planCta planCtaLight"}>{plan.cta}</Link>}
            {plan.featured && <p className="planNote">Proposed launch price; real billing disabled. Usage limits are in beta and subject to testing.</p>}
          </article>
        ))}
      </section>
      <section className="pricingValue">
        <div><span className="eyebrow">BUILT AROUND YOU</span><h2>Not just a new look.<br/><em>A better hair routine.</em></h2></div>
        <div className="valuePoints">
          <p><b>01</b><span><strong>Know what suits your routine</strong><small>Recommendations consider your hair profile and the time you have.</small></span></p>
          <p><b>02</b><span><strong>Explore before you commit</strong><small>Try new directions before your next salon appointment.</small></span></p>
          <p><b>03</b><span><strong>Know how to recreate it</strong><small>Clear steps, useful tools and a ready-to-use salon request.</small></span></p>
        </div>
      </section>
      <section className="pricingFaq">
        <h2>Good to know</h2>
        <p><strong>Can I use StyleMuse for free?</strong><br/>Yes. The Free plan is designed to let you experience the core hair recommendation journey.</p>
        <p><strong>Can I subscribe to Premium today?</strong><br/>Real billing is not available yet. Test checkout is available only in the sandbox. Monthly limits count AI requests, including unsuccessful requests after processing starts.</p>
        <p><strong>Are AI results guaranteed?</strong><br/>No. StyleMuse provides creative styling guidance. Results depend on the photo, hair characteristics and personal preferences.</p>
      </section>
      <footer className="pricingFooter"><Link className="brand" href="/">style<span>muse</span><i>.</i></Link><small>© 2026 StyleMuse · <Link href="/privacy">Photo & data information</Link></small></footer>
    </main>
  );
}
