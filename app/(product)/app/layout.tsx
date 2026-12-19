import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My jobs",
  description: "Start a job from a description or open the sample loan-officer role with 20 pre-screened resumes.",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return children;
}
