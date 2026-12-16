import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import SplashScreen from "@/components/SplashScreen";
import PwaInstallBar from "@/components/PwaInstallBar";
import WhatsNewModal from "@/components/WhatsNewModal";

export const metadata: Metadata = {
  title: "Bulgurlu Mahallesi",
  description: "Bulgurlu Mahallesi İletişim & Dayanışma Portalı",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Bulgurlu", statusBarStyle: "black-translucent" },
  icons: { icon: "/app-icon.png", apple: "/app-icon.png" },
};

export const viewport: Viewport = { themeColor: "#1B4332", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body suppressHydrationWarning className="min-h-screen overflow-x-hidden antialiased">
        <SplashScreen />
        <WhatsNewModal />
        <div className="mx-auto w-full max-w-lg">
          <PwaInstallBar />
        </div>
        {children}
        <Script id="sw-register" strategy="afterInteractive">{`
          if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
            window.addEventListener('load', function () {
              navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function(){});
            });
          }
        `}</Script>
      </body>
    </html>
  );
}
