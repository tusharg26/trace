import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/trace/site-header";

export const metadata: Metadata = {
  title: "Trace — Food sourcing, verified",
  description:
    "Upload a food label or barcode. Trace tells you what can be verified, what looks risky, and what is still unknown — without overclaiming.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg font-sans text-foreground antialiased">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-5 py-10">{children}</main>
      </body>
    </html>
  );
}
