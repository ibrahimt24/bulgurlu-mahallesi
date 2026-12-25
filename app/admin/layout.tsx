import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bulgurlu Admin",
  manifest: "/manifest-admin.json",
  appleWebApp: { capable: true, title: "Admin Panel", statusBarStyle: "black-translucent" },
  robots: { index: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
