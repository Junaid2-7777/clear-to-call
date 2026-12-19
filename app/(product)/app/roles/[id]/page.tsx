import { Suspense } from "react";
import RoleWorkspace from "@/components/RoleWorkspace";

export default async function RolePage({ params }: PageProps<"/app/roles/[id]">) {
  const { id } = await params;
  return (
    <Suspense>
      <RoleWorkspace id={id} />
    </Suspense>
  );
}
