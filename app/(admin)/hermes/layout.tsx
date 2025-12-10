"use client";

import { SidebarProvider } from "@/app/(admin)/hermes/context/SidebarContext";
import { ThemeProvider } from "@/app/(admin)/hermes/context/ThemeContext";
import AppHeader from "@/app/(admin)/hermes/layout/AppHeader";
import { AdminGuard } from "@/components/admin-guard";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
});

export default function HermesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminGuard>
      <ThemeProvider>
        <SidebarProvider>
          <div className={`${outfit.className} min-h-screen -mt-[20px] bg-white motion-reduce:transition-none transition-colors duration-400 dark:bg-gray-900`}>
            <AppHeader />
            {children}
          </div>
        </SidebarProvider>
      </ThemeProvider>
    </AdminGuard>
  );
}
