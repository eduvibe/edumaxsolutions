import { redirect } from "next/navigation";

export const metadata = {
  title: "Teacher Resources",
};

export default function LegacyTeacherDashboardPage() {
  redirect("/learn/teacher/resources");
}
