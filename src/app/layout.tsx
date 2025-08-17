import React from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
// import { Auth0ProviderClient } from "@/components/auth0-client-provider";
// import { ReduxProvider } from "./redux-provider";
import Providers from "@/components/providers";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarRight } from "@/components/sidebar-right";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LoopJammer",
  description: "Social music loop creation platform",
  icons: {
    icon: "/favicon.ico",
  },
  other: {
    grammarly: "disable",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>
          <SidebarProvider
            style={
              {
                "--sidebar-width": "calc(var(--spacing) * 55)",
                "--header-height": "calc(var(--spacing) * 12)",
              } as React.CSSProperties
            }
          >
            <AppSidebar variant="inset" />
            <SidebarTrigger />
            <SidebarInset className="min-h-screen">{children}</SidebarInset>
            {/* <SidebarTrigger /> */}
            <SidebarRight />
          </SidebarProvider>
        </Providers>
      </body>
    </html>
  );
}
