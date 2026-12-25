import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEMPLATE_SELECT } from "@/lib/platform/store";

describe("templates Supabase select", () => {
  it("only requests columns defined by the checked-in templates table schema", () => {
    const schema = readFileSync("supabase/schema.sql", "utf8");
    const table = schema.match(/create table if not exists templates\s*\(([\s\S]*?)\n\);/i)?.[1];
    expect(table).toBeTruthy();

    const schemaColumns = new Set(
      (table ?? "")
        .split("\n")
        .map((line) => line.trim().match(/^([a-z_]+)\s/iu)?.[1])
        .filter((column): column is string => Boolean(column)),
    );
    const selectedColumns = TEMPLATE_SELECT.split(",");

    expect(selectedColumns).toContain("subject_slug");
    expect(selectedColumns).not.toContain("subject_category");
    for (const column of selectedColumns) expect(schemaColumns, `templates.${column} is in schema`).toContain(column);
  });
});
