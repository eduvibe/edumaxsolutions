import { TutorLoginContent } from "@/components/platform/TutorLoginContent";

export const metadata = {
  title: "EduMax Learn Staff Login",
  robots: { index: false, follow: false },
};

export default function LearnAdminLoginPage() {
  return <TutorLoginContent staffOnly />;
}
