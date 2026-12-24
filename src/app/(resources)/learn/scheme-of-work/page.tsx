import { redirect } from "next/navigation";

// Keep old bookmarks working; the shared class/term/subject scheme flow is under the student and teacher experiences.
export default function LegacySchemeOfWorkRedirect() {
  redirect("/learn/subjects?section=jss");
}
