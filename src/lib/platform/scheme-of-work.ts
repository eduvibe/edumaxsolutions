export function parseSchemeSubtopics(content: string, details: Record<string, unknown> = {}): string[] {
  const storedItems = details.content_items;
  const candidates = Array.isArray(storedItems)
    ? storedItems.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  const sourceItems = candidates.length > 0 ? candidates : content ? [content] : [];
  const subtopics: string[] = [];
  const seen = new Set<string>();

  for (const source of sourceItems) {
    // Bullet/newline boundaries and commas/semicolons separate syllabus subtopics.
    // Keep punctuation inside parenthetical examples together (e.g. "tools (A, B)").
    const normalized = source
      .replace(/\r/g, "\n")
      .replace(/(^|\n)\s*[•●▪◦*-]\s*/g, "$1\u0000")
      .replace(/\n+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    let current = "";
    let parentheses = 0;
    const push = () => {
      const value = current.trim().replace(/^[-–—•\s]+|[-–—•\s]+$/g, "");
      if (value && !/^[-–—]+$/.test(value) && !seen.has(value.toLocaleLowerCase())) {
        seen.add(value.toLocaleLowerCase());
        subtopics.push(value);
      }
      current = "";
    };

    for (const character of normalized) {
      if (character === "(") parentheses += 1;
      if (character === ")") parentheses = Math.max(0, parentheses - 1);
      if (character === "\u0000" || ((character === "," || character === ";") && parentheses === 0)) push();
      else current += character;
    }
    push();
  }

  return subtopics;
}
