import "server-only";
import metrics from "./noto-sans-metrics.json";
import { noteText, type LearnNote } from "./learnNotes";

type PdfSection = { title: string; objective?: string | null; notes: LearnNote[] };
const glyphs = metrics.glyphs as Record<string, number[]>;
const scale = (n: number) => Math.round(n * 1000 / metrics.units);
const hex = (n: number) => n.toString(16).padStart(4, "0");

function characters(text: string) {
  return Array.from(text.normalize("NFC")).flatMap((character) => {
    if (glyphs[String(character.codePointAt(0))]) return [character];
    const simple = character.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return Array.from(simple).map((c) => glyphs[String(c.codePointAt(0))] ? c : "?");
  });
}
function width(text: string, size: number) {
  return characters(text).reduce((sum, c) => sum + scale(glyphs[String(c.codePointAt(0))][1]) * size / 1000, 0);
}
function wrap(text: string, size: number, max: number) {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (line && width(`${line} ${word}`, size) > max) { lines.push(line); line = ""; }
      if (width(word, size) > max) {
        for (const char of characters(word)) {
          if (width(line + char, size) > max) { lines.push(line); line = ""; }
          line += char;
        }
      } else line = line ? `${line} ${word}` : word;
    }
    if (line) lines.push(line);
    lines.push("");
  }
  return lines;
}

export function makeLearnPdf(title: string, sections: PdfSection[]): Buffer {
  const used = new Map<number, string>();
  const pages: string[] = [];
  let commands: string[] = [];
  let y = 790;
  function line(text: string, size: number) {
    if (y < 55) { pages.push(commands.join("\n")); commands = []; y = 790; }
    if (text) {
      const encoded = characters(text).map((c) => {
        const id = glyphs[String(c.codePointAt(0))][0];
        used.set(id, c);
        return hex(id);
      }).join("");
      commands.push(`BT /F1 ${size} Tf 48 ${y} Td <${encoded}> Tj ET`);
    }
    y -= size + 5;
  }
  for (const part of wrap(title, 19, 495)) line(part, 19);
  for (const section of sections) {
    for (const part of wrap(section.title, 15, 495)) line(part, 15);
    if (section.objective) for (const part of wrap(`Learning objective: ${section.objective}`, 11, 495)) line(part, 11);
    for (const note of section.notes) for (const part of wrap(noteText(note.content), 11, 495)) line(part, 11);
  }
  pages.push(commands.join("\n"));
  const font = Buffer.from(metrics.font, "base64");
  const objects: Buffer[] = [];
  const add = (value: string | Buffer) => { objects.push(Buffer.isBuffer(value) ? value : Buffer.from(value)); return objects.length; };
  const stream = (data: Buffer, extra = "") => Buffer.concat([Buffer.from(`<< /Length ${data.length} ${extra} >>\nstream\n`), data, Buffer.from("\nendstream")]);
  add("<< /Type /Catalog /Pages 2 0 R >>");
  add("");
  add("<< /Type /Font /Subtype /Type0 /BaseFont /NotoSans /Encoding /Identity-H /DescendantFonts [4 0 R] /ToUnicode 7 0 R >>");
  const widths = [...used.keys()].map((id) => {
    const entry = Object.values(glyphs).find((g) => g[0] === id);
    return `${id} [${scale(entry?.[1] ?? 500)}]`;
  }).join(" ");
  add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /NotoSans /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 5 0 R /CIDToGIDMap /Identity /W [${widths}] >>`);
  add(`<< /Type /FontDescriptor /FontName /NotoSans /Flags 32 /FontBBox [${metrics.bbox.map(scale).join(" ")}] /ItalicAngle 0 /Ascent ${scale(metrics.ascent)} /Descent ${scale(metrics.descent)} /CapHeight 700 /StemV 80 /FontFile2 6 0 R >>`);
  add(stream(font, `/Length1 ${font.length}`));
  const mappings = [...used.entries()].map(([id, c]) => `<${hex(id)}> <${hex(c.codePointAt(0)!)}>`);
  const chunks: string[] = [];
  for (let i = 0; i < mappings.length; i += 100) {
    const group = mappings.slice(i, i + 100);
    chunks.push(`${group.length} beginbfchar\n${group.join("\n")}\nendbfchar`);
  }
  add(stream(Buffer.from(`/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${chunks.join("\n")}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend end`)));
  const pageIds: number[] = [];
  for (const page of pages) {
    const id = objects.length + 1;
    pageIds.push(id);
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${id + 1} 0 R >>`);
    add(stream(Buffer.from(page)));
  }
  objects[1] = Buffer.from(`<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`);
  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n")];
  const offsets = [0];
  let length = parts[0].length;
  objects.forEach((obj, index) => {
    offsets.push(length);
    const part = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), obj, Buffer.from("\nendobj\n")]);
    parts.push(part); length += part.length;
  });
  const xref = length;
  parts.push(Buffer.from(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`));
  return Buffer.concat(parts);
}
