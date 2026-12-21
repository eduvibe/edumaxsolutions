import { LessonVideoEditor } from "@/components/platform/LessonVideoEditor";
import Link from "next/link";

export const metadata = { title: "Manage lesson videos | EduMax Learn" };
export default async function LessonVideosPage({ searchParams }: { searchParams: Promise<{ topic?: string; lesson?: string }> }) {
  const { topic, lesson } = await searchParams;
  return <div className="mx-auto max-w-3xl space-y-5 px-4 py-10">
    <Link href="/learn/teacher/admin" className="text-sm underline">← Learn admin</Link>
    <h1 className="text-3xl font-extrabold">Add a lesson video</h1>
    <p>Enter the topic slug and subtopic number from the lesson page. YouTube and Vimeo links play inside Learn.</p>
    <LessonVideoEditor topic={topic?.slice(0, 200)} lesson={lesson?.slice(0, 6)} />
  </div>;
}
