import { AppInitializer } from "@/components/app-initializer";
import { AuthGuard } from "@/components/auth-guard";
import { HelpButton } from "@/components/help-button";
import { OnboardingModal } from "@/components/onboarding-modal";
import { SidebarNav } from "@/components/sidebar-nav";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/hooks/useAuth";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import type React from "react";
import "./globals.css";

// Updated fonts for warm, aspirational feel
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-serif" });
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Vamo – 100 Days to 100K",
  description: "Get 10 paying customers in 100 days and unlock the $100K prize",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">
        <AuthProvider>
          <AuthGuard>
            <AppInitializer>
              <SidebarNav />
              <main className="ml-64">{children}</main>
              <Toaster />
              <HelpButton />
              <OnboardingModal />
            </AppInitializer>
          </AuthGuard>
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
