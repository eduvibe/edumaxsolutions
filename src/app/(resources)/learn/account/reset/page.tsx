import { redirect } from "next/navigation";

export const metadata = {
  title: "Learn resources",
};

export default function StudentResetPage() {
  redirect("/learn");
}
