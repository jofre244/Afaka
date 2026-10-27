
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AFaka | Gestion sanitaire des bénéficiaires",
  description:
    "Plateforme de gestion sanitaire des bénéficiaires.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
