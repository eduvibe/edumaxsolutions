export const metadata = { title: "Search lessons | EduMax Learn" };
export default function SearchPage() {
  return <div className="mx-auto max-w-3xl px-4 py-12">
    <h1 className="text-3xl font-extrabold">Search Learn</h1>
    <form action="/learn" role="search" className="mt-6 flex gap-2">
      <label htmlFor="lesson-search" className="sr-only">Subject, topic or subtopic</label>
      <input id="lesson-search" name="q" maxLength={80} placeholder="Subject, topic or subtopic"
        className="min-w-0 flex-1 rounded-lg border border-black/20 bg-white px-4 py-2 text-black" />
      <button className="rounded-lg bg-black px-4 text-white">Search</button>
    </form>
  </div>;
}
