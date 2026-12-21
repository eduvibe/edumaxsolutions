import { LearnShell } from "@/components/platform/LearnShell";
import { getLearnAdminLoginPath } from "@/lib/platform/adminLoginPath";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <LearnShell adminLoginPath={getLearnAdminLoginPath()}>{children}</LearnShell>;
}
