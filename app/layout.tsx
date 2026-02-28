import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { ThemeProvider } from "@/providers/theme-provider";
import { InstantProvider } from "@/providers/instant-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Paneles MX — Materiales Premium para Interiorismo",
  description:
    "Lambrín acústico, duela y SPC. Visualiza tu espacio con IA y cotiza al instante.",
};

type LayoutProps = Readonly<{
  children: React.ReactNode;
  params?: Promise<Record<string, string | string[]>>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}>;

export default async function RootLayout({ children, params, searchParams }: LayoutProps) {
  if (params) await params;
  if (searchParams) await searchParams;
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${playfair.variable} antialiased min-h-screen`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <InstantProvider>{children}</InstantProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
