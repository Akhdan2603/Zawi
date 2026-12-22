import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { TeacherShell } from "@/components/teacher/TeacherShell";

export const dynamic = "force-dynamic";

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/masuk?next=/guru");
  }
  if (ctx.role !== "teacher") {
    redirect("/app");
  }

  return <TeacherShell teacherName={ctx.fullName}>{children}</TeacherShell>;
}
