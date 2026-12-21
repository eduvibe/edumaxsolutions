import Link from "next/link";
import { BookOpen, ClipboardList, FileText, GraduationCap, Presentation, Send } from "lucide-react";

const audiences = {
  teachers: {
    title: "Teaching resources for Nigerian schools",
    intro: "Plan lessons with curriculum topics, lesson notes, editable PowerPoint slides, worksheets and assessment ideas for primary, JSS and SSS classes.",
    links: [
      { title: "Browse curriculum topics", text: "Find the topics and subtopics for your class.", href: "/learn/subjects", icon: GraduationCap },
      { title: "PowerPoint templates and worksheets", text: "Explore available editable teaching templates.", href: "/learn/templates", icon: Presentation },
      { title: "Lesson notes", text: "Choose a subject and topic to read published lesson notes.", href: "/learn/subjects", icon: FileText },
      { title: "Contribute content", text: "Share teaching ideas for editorial review.", href: "/learn/contribute", icon: Send },
    ],
  },
  students: {
    title: "Study resources for Nigerian students",
    intro: "Find curriculum topics for your class, read available notes, practise with online quizzes and watch lesson videos. Public learning resources are open without student sign-in.",
    links: [
      { title: "Browse subjects and lessons", text: "Choose primary, JSS or SSS, then your subject and class.", href: "/learn/subjects", icon: BookOpen },
      { title: "Search lessons", text: "Search for a subject, topic or subtopic you are studying.", href: "/learn/search", icon: FileText },
      { title: "Practice quizzes", text: "Open a lesson and choose its online quiz when available.", href: "/learn/subjects", icon: ClipboardList },
    ],
  },
};

export function LearnAudience({ audience }: { audience: keyof typeof audiences }) {
  const content = audiences[audience];
  return <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
    <h1 className="text-4xl font-extrabold tracking-tight">{content.title}</h1>
    <p className="mt-4 max-w-2xl leading-relaxed text-black/70 dark:text-white/70">{content.intro}</p>
    {audience === "students" && <form action="/learn" className="mt-6 flex max-w-lg gap-2" role="search">
      <label className="sr-only" htmlFor="student-search">Search lessons</label>
      <input id="student-search" name="q" placeholder="Search subjects or topics" maxLength={80}
        className="min-w-0 flex-1 rounded-lg border border-black/20 bg-white px-4 py-2 text-black" />
      <button className="rounded-lg bg-black px-4 text-white">Search</button>
    </form>}
    <div className="mt-8 grid gap-4 sm:grid-cols-2">
      {content.links.map(({ title, text, href, icon: Icon }) => <Link key={title} href={href} prefetch={false}
        className="rounded-2xl border border-black/15 bg-white/50 p-6 hover:bg-white dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10">
        <Icon className="mb-4 h-6 w-6" /><h2 className="text-xl font-bold">{title}</h2>
        <p className="mt-2 text-sm text-black/65 dark:text-white/65">{text}</p>
      </Link>)}
    </div>
  </div>;
}
