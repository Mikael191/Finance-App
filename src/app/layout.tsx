import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/layout/app-providers";
import { PwaRegistrar } from "@/components/layout/pwa-registrar";

export const metadata: Metadata = {
  title: "Personal Finance Advanced",
  description: "Plataforma completa para finanças pessoais, orçamento, metas e investimentos.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <AppProviders>
          <PwaRegistrar />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
