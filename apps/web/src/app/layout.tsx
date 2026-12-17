import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Nunito({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SpeakQaz AI - Қазақша түсініп, ағылшынша сөйле",
  description:
    "Қазақша түсініп, ағылшынша сөйле. Қазақша сөйлейтін бастаушыларға арналған AI тәлімгер: дауыспен сөйлесу, қателерді қазақша түсіндіру және қадамдық сабақтар.",
  applicationName: "SpeakQaz AI",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "SpeakQaz", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#f8f4e8",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="kk" className={`${inter.variable} h-full`}>
      <body className="min-h-full">
        <Providers>
          <div className="phone-frame">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
