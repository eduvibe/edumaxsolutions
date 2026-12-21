import { SubjectBrowser } from "@/components/platform/SubjectBrowser";
import { isLearnSection, learnSubjectCards } from "@/lib/platform/learnCatalog";

export const metadata = {
  title: "Nigerian Primary, JSS and SSS Subjects | EduMax Learn",
  description: "Browse school subjects and curriculum topics by level and class, with lesson notes and practice resources for Nigerian schools.",
};

export default async function SubjectsPage({ searchParams }: {
  searchParams: Promise<{ section?: string; page?: string }>;
}) {
  const params = await searchParams;
  const section = isLearnSection(params.section) ? params.section : "primary";
  const parsedPage = Number(params.page ?? 1);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const result = await learnSubjectCards(section, page, 12);
  return <SubjectBrowser section={section} {...result} />;
}
