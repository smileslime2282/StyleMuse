import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://getstylemuse.app"),
  title: "StyleMuse — AI Hairstyle Studio & Virtual Try-On",
  description:
    "Discover hairstyles made for you. Upload your photo, get personalized AI hairstyle recommendations and preview your new look with StyleMuse.",
  applicationName: "StyleMuse",
  icons:{icon:"/icon.svg",apple:"/app-icon/192"},
  alternates:{canonical:"/"},
  appleWebApp:{capable:true,statusBarStyle:"default",title:"StyleMuse"},
  keywords: [
    "AI hairstyle",
    "virtual hairstyle try on",
    "hairstyle generator",
    "AI hair stylist",
    "hair inspiration",
    "virtual hair makeover"
  ],
  openGraph: {
    title: "StyleMuse — Your Personal AI Hair Stylist",
    description:
      "Find your next hairstyle with personalized AI recommendations and virtual try-on.",
    url: "https://getstylemuse.app",
    siteName: "StyleMuse",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "StyleMuse — Your Personal AI Hair Stylist",
    description:
      "Discover your next look with AI-powered hairstyle recommendations."
  },
  robots: {
    index: process.env.VERCEL_ENV === "production",
    follow: process.env.VERCEL_ENV === "production"
  }
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
