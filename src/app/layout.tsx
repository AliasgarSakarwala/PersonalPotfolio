import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const archivo = localFont({
  src: "../fonts/archivo.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

/** Made for scientific papers. Only Research and Experience use these three, so they wait their turn. */
const stix = localFont({ src: "../fonts/stix-two-text.woff2", variable: "--font-stix", weight: "400 700", display: "swap", preload: false });
const pen = localFont({ src: "../fonts/reenie-beanie.woff2", variable: "--font-pen", display: "swap", preload: false });
const student = localFont({ src: "../fonts/nanum-pen.woff2", variable: "--font-student", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Aliasgar Sakarwala",
  description: "Aliasgar Sakarwala, software engineer and Columbia computer science grad student.",
};

export const viewport: Viewport = { themeColor: "#06070b", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${stix.variable} ${pen.variable} ${student.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
