import type { Metadata, Viewport } from "next";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import SplashScreen from "@/components/SplashScreen";
import PwaInstallBar from "@/components/PwaInstallBar";
import IosInstallBanner from "@/components/IosInstallBanner";
import WhatsNewModal from "@/components/WhatsNewModal";
import PushPromptSheet from "@/components/PushPromptSheet";
import SwUpdateBanner from "@/components/SwUpdateBanner";
import UpdatePrompt from "@/components/UpdatePrompt";
import InstagramBrowserBanner from "@/components/InstagramBrowserBanner";

export const metadata: Metadata = {
  metadataBase: new URL("https://bulgurlumahallesi.com"),
  title: "Bulgurlu Mobil",
  description: "Bulgurlu Mahallesi Mobil Uygulaması",
  alternates: { canonical: "/" },
  openGraph: {
    url: "https://bulgurlumahallesi.com",
    siteName: "Bulgurlu Mahallesi",
    title: "Bulgurlu Mobil",
    description: "Bulgurlu Mahallesi Mobil Uygulaması",
    locale: "tr_TR",
    type: "website",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Bulgurlu", statusBarStyle: "black-translucent" },
  icons: { icon: "/app-icon.png", apple: "/app-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#1B4332",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://tiles.openfreemap.org" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://tiles.openfreemap.org" />
        <link rel="preload" as="image" href="/icons/logo-header.webp" fetchPriority="high" />
        <link rel="preload" as="image" href="/splash/01_yagmurlu_cadde.webp" fetchPriority="high" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.__deferredInstallPrompt=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__deferredInstallPrompt=e;});window.addEventListener('appinstalled',function(){window.__deferredInstallPrompt=null;});`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen overflow-x-hidden antialiased"
      >
        <InstagramBrowserBanner />
        <SplashScreen />
        <WhatsNewModal />
        <PushPromptSheet />
        <div className="mx-auto w-full max-w-lg">
          <PwaInstallBar />
        </div>
        {children}
        <IosInstallBanner />
        <SwUpdateBanner />
        <UpdatePrompt />
      </body>
    </html>
  );
}
