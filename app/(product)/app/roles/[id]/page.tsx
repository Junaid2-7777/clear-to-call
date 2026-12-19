import type { Metadata } from "next";
import { Suspense } from "react";
import RoleWorkspace from "@/components/RoleWorkspace";

// Each job is private to whoever has the link: give it a title, keep it out of search engines.
export const metadata: Metadata = { title: "Shortlist", robots: { index: false, follow: false } };

export default async function RolePage({ params }: PageProps<"/app/roles/[id]">) {
  const { id } = await params;
  return (
    <Suspense>
      <RoleWorkspace id={id} />
    </Suspense>
  );
}
