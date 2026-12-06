import { searchSuggestions } from "@/lib/data";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.slice(0, 60).trim() ?? "";
  if (q.length < 2) return Response.json([]);
  const hits = await searchSuggestions(q);
  return Response.json(hits, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" } });
}
