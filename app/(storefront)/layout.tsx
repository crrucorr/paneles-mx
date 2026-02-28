import { CartProvider } from "@/providers/cart-provider";
import { Header } from "@/components/storefront/header";
import { Footer } from "@/components/storefront/footer";
import { EnsureProfile } from "@/components/ensure-profile";

type StorefrontLayoutProps = {
  children: React.ReactNode;
  params?: Promise<Record<string, string | string[]>>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function StorefrontLayout({
  children,
  params,
  searchParams,
}: StorefrontLayoutProps) {
  if (params) await params;
  if (searchParams) await searchParams;
  return (
    <CartProvider>
      <EnsureProfile />
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </CartProvider>
  );
}
