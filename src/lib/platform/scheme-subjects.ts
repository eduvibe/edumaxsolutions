const subjectGroups = [
  {
    slug: "agriculture",
    name: "Agriculture",
    aliases: ["agriculture", "agricultural-science"],
  },
  {
    slug: "catering-craft",
    name: "Catering Craft",
    aliases: ["catering-craft", "catering-and-craft", "catering-and-craft-practice"],
  },
  {
    slug: "christian-religious-studies",
    name: "Christian Religious Studies",
    aliases: ["christian-religious-studies", "christian-religious-studies-crs"],
  },
  {
    slug: "cultural-and-creative-arts",
    name: "Cultural and Creative Arts",
    aliases: ["cultural-and-creative-arts", "cultural-and-creative-arts-cca"],
  },
  {
    slug: "islamic-religious-studies",
    name: "Islamic Religious Studies",
    aliases: ["islamic-religious-studies", "islamic-religious-studies-irs"],
  },
  {
    slug: "solar-photovoltaic-installation-and-maintenance",
    name: "Solar Photovoltaic Installation and Maintenance",
    aliases: [
      "solar-photovoltaic-installation-and-maintenance",
      "solar-photovoltaic-pv-installation-and-maintenance",
    ],
  },
  {
    slug: "horticulture-and-crop-production",
    name: "Horticulture and Crop Production",
    aliases: ["horticulture-and-crop-production", "horticulture-and-crop-production-scheme-of-wor"],
  },
] as const;

const groupByAlias = new Map<string, (typeof subjectGroups)[number]>();
for (const group of subjectGroups) for (const alias of group.aliases) groupByAlias.set(alias, group);

export function canonicalSchemeSubjectSlug(slug: string): string {
  return groupByAlias.get(slug.toLowerCase())?.slug ?? slug.toLowerCase();
}

export function schemeSubjectSlugCandidates(slug: string): string[] {
  const group = groupByAlias.get(slug.toLowerCase());
  return group ? [...group.aliases] : [slug.toLowerCase()];
}

function titleCaseSubject(name: string): string {
  const smallWords = new Set(["and", "of", "in", "for", "the"]);
  const acronyms = new Set(["cca", "crs", "irs", "pv", "gsm"]);
  return name
    .trim()
    .toLocaleLowerCase()
    .replace(/\b[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu, (word, offset: number) => {
      if (acronyms.has(word)) return word.toLocaleUpperCase();
      return offset > 0 && smallWords.has(word) ? word : word.charAt(0).toLocaleUpperCase() + word.slice(1);
    });
}

export function displaySchemeSubjectName(slug: string, sourceName: string): string {
  return groupByAlias.get(slug.toLowerCase())?.name ?? titleCaseSubject(sourceName);
}

export function canonicalizeSchemeSubject(slug: string, sourceName: string) {
  return {
    slug: canonicalSchemeSubjectSlug(slug),
    name: displaySchemeSubjectName(slug, sourceName),
  };
}
