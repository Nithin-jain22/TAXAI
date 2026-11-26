import type { Metadata } from "next";
import "./globals.css";
import { TaxAIProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "TaxAI — Billing to Pre-Auditing for Indian MSMEs",
  description: "GST POS Billing, Auto-Profit Ledger, and Pre-Audit Pack Generator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <TaxAIProvider>{children}</TaxAIProvider>
      </body>
    </html>
  );
}
