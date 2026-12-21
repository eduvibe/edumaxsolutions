import { LearnPublishEditor } from "@/components/platform/LearnPublishEditor";
import { learnSubjects } from "@/lib/platform/learnCatalog";
import Link from "next/link";

export const metadata = { title: "Publish resources | EduMax Learn" };
export default async function PublishPage() {
  const subjects = await learnSubjects();
  return <div className="mx-auto max-w-3xl space-y-5 px-4 py-10">
    <Link href="/learn/teacher/admin" className="text-sm underline">← Learn admin</Link>
    <h1 className="text-3xl font-extrabold">Publish learning resources</h1>
    <p>Choose the curriculum location and publish an edited lesson note, worksheet or quiz question.</p>
    <LearnPublishEditor subjects={subjects.map(({ slug, name }) => ({ slug, name }))} />
  </div>;
}
