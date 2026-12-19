import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import "./globals.css";

const mona = Mona_Sans({ variable: "--font-mona", subsets: ["latin"], axes: ["wdth"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const SITE = "https://clear2call.junaidahamed.cv";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "Clear to Call · Know who to call first",
    template: "%s · Clear to Call",
  },
  description:
    "Drop in a pile of resumes. Clear to Call reads every one against your job, shows the proof behind each score, and tells you who to phone first and what to ask.",
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "Clear to Call",
    title: "Clear to Call · Know who to call first",
    description: "An AI recruiting agent that shortlists resumes with a quote from the resume behind every score.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#06100c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
