import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const policyFiles = ["supabase/rls_policies.sql", "supabase/topic_notes_collab.sql"];
const sources = policyFiles.map((path) => readFileSync(path, "utf8"));

function policy(source: string, name: string) {
  return source.match(new RegExp(`create policy ${name}\\b[\\s\\S]*?;`, "i"))?.[0] ?? "";
}

describe("collaborative-note RLS policy contracts", () => {
  it("restricts topic-note inserts to teachers and updates to admins in every policy script", () => {
    for (const source of sources) {
      expect(policy(source, "topic_notes_insert_auth")).toContain("public.is_teacher()");
      expect(policy(source, "topic_notes_insert_auth")).toContain("content = ''");
      const update = policy(source, "topic_notes_update_auth");
      expect(update).toContain("public.is_admin()");
      expect(update).not.toMatch(/using\s*\(\s*true\s*\)/i);
      expect(update).not.toMatch(/with check\s*\(\s*true\s*\)/i);
    }
  });

  it("prevents anonymous callers from tampering with public counter RPCs", () => {
    const source = sources[0];
    expect(source).toMatch(/revoke execute on function public\.increment_note_views\(uuid\) from public, anon, authenticated;/i);
    expect(source).toMatch(/revoke execute on function public\.increment_template_downloads\(uuid\) from public, anon, authenticated;/i);
    expect(source).toMatch(/grant execute on function public\.increment_note_views\(uuid\) to service_role;/i);
    expect(source).toMatch(/where id = note_id and published = true;/i);
  });

  it("restricts suggestions, votes, and revision reads to teacher roles", () => {
    for (const source of sources) {
      expect(policy(source, "note_suggestions_select_auth")).toContain("public.is_teacher()");
      expect(policy(source, "note_suggestions_insert_auth")).toContain("public.is_teacher()");
      const update = policy(source, "note_suggestions_update_auth");
      expect(update).toContain("public.is_admin()");
      expect(policy(source, "suggestion_votes_select_auth")).toContain("public.is_teacher()");
      expect(policy(source, "suggestion_votes_insert_auth")).toContain("public.is_teacher()");
      expect(policy(source, "note_revisions_select_auth")).toContain("public.is_teacher()");
    }
  });
});
