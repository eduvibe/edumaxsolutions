import { redirect } from "next/navigation";

// Keep old bookmarks working while the unified class/term/subject browser lives in Browse Resources.
export default function LegacySchemeOfWorkRedirect() {
  redirect("/learn/subjects?section=jss");
}
