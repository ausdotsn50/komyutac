import type { Metadata } from "next";

import { atkinson, notoSansPeso } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "KomyuTac",
  description:
    "A commute guide for jeepney and multicab commuters in Tacloban City: which ride to take, where to get on and off, and the fare.",
  // Added to an iPhone's home screen, it opens full screen under this name.
  appleWebApp: { capable: true, title: "KomyuTac" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${atkinson.variable} ${notoSansPeso.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-surface text-ink wide:bg-ground">
        {children}
      </body>
    </html>
  );
}
