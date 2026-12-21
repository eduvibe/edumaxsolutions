import { searchLearn } from "@/lib/platform/learnCatalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 80) return Response.json({ subjects: [], topics: [], subtopics: [] });
  try {
    return Response.json(await searchLearn(query, 5));
  } catch {
    return Response.json({ error: "Search is temporarily unavailable." }, { status: 503 });
  }
}
