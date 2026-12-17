import { redirect } from "next/navigation";

export const metadata = {
  title: "Learn resources",
};

export default function StudentRecoverPage() {
  redirect("/learn");
}
