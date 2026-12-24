import { describe, expect, it } from "vitest";
import { isOptionalSupabaseRelationMissing, readOptionalSupabaseRelation } from "@/lib/platform/optional-supabase-relation";

const uniqueRelation = (label: string) => `test_${label}_${crypto.randomUUID().replaceAll("-", "")}`;

describe("optional Supabase relation reads", () => {
  it("remembers a confirmed missing relation and skips later calls during the cooldown", async () => {
    const relation = uniqueRelation("missing");
    let calls = 0;
    const fallback: string[] = [];

    const first = await readOptionalSupabaseRelation(relation, async () => {
      calls += 1;
      throw { code: "PGRST205", message: "Could not find the table in the schema cache" };
    }, fallback);
    const second = await readOptionalSupabaseRelation(relation, async () => {
      calls += 1;
      return ["unexpected"];
    }, fallback);

    expect(first).toBe(fallback);
    expect(second).toBe(fallback);
    expect(calls).toBe(1);
    expect(isOptionalSupabaseRelationMissing(relation)).toBe(true);
  });

  it("coalesces concurrent discovery requests for the same missing relation", async () => {
    const relation = uniqueRelation("concurrent");
    let calls = 0;
    let rejectProbe: ((error: unknown) => void) | undefined;
    const fallback: string[] = [];
    const first = readOptionalSupabaseRelation(relation, () => {
      calls += 1;
      return new Promise<string[]>((_resolve, reject) => { rejectProbe = reject; });
    }, fallback);
    const second = readOptionalSupabaseRelation(relation, async () => {
      calls += 1;
      return ["unexpected"];
    }, fallback);

    await Promise.resolve();
    rejectProbe?.({ code: "42P01", message: "relation does not exist" });
    const [firstResult, secondResult] = await Promise.all([first, second]);

    expect(firstResult).toBe(fallback);
    expect(secondResult).toBe(fallback);
    expect(calls).toBe(1);
  });

  it("keeps reading a relation after its first successful probe", async () => {
    const relation = uniqueRelation("available");
    let calls = 0;
    const read = async () => `value-${++calls}`;

    expect(await readOptionalSupabaseRelation(relation, read, "fallback")).toBe("value-1");
    expect(await readOptionalSupabaseRelation(relation, read, "fallback")).toBe("value-2");
    expect(calls).toBe(2);
    expect(isOptionalSupabaseRelationMissing(relation)).toBe(false);
  });
});
