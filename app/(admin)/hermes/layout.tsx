"use client";

import { SidebarProvider } from "@/app/(admin)/hermes/context/SidebarContext";
import { ThemeProvider } from "@/app/(admin)/hermes/context/ThemeContext";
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
      <div className={`${outfit.className} dark:bg-gray-900`}>
        <ThemeProvider>
          <SidebarProvider>{children}</SidebarProvider>
        </ThemeProvider>
      </div>
    </AdminGuard>
  );
}
