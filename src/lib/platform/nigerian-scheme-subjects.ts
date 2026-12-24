import type { SchemeClassLevel } from "@/lib/platform/types";

export type NigerianSchemeCatalogSubject = {
  id: string;
  name: string;
  slug: string;
  keyStages: string[];
  availableClassLevels: SchemeClassLevel[];
};

// Offline subject index transcribed from the supplied Nigerian scheme-of-work
// seed rows. This is only a catalog fallback; Supabase remains authoritative
// for live topics and lessons.
export const nigerianSchemeSubjects: NigerianSchemeCatalogSubject[] = [
  { id: "ng-jss-beauty", name: "Beauty and Cosmetology", slug: "beauty-and-cosmetology", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-business", name: "Business Studies", slug: "business-studies", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-crs", name: "Christian Religious Studies", slug: "christian-religious-studies", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-computer-repairs", name: "Computer Hardware and GSM Repairs", slug: "computer-hardware-and-gsm-repairs", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-cca", name: "Cultural and Creative Arts", slug: "cultural-and-creative-arts", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-digital-technologies", name: "Digital Technologies", slug: "digital-technologies", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-ss-digital-technologies", name: "Digital Technologies", slug: "digital-technologies", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-jss-english", name: "English Studies", slug: "english-studies", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-ss-english", name: "English Language", slug: "english-language", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-jss-fashion", name: "Fashion Design and Garment Making", slug: "fashion-design-and-garment-making", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-french", name: "French", slug: "french", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-horticulture", name: "Horticulture and Crop Production", slug: "horticulture-and-crop-production", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-science", name: "Intermediate Science", slug: "intermediate-science", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-islamic-studies", name: "Islamic Religious Studies", slug: "islamic-religious-studies", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-livestock", name: "Livestock Farming", slug: "livestock-farming", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-mathematics", name: "Mathematics", slug: "mathematics", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-history", name: "Nigerian History", slug: "nigerian-history", keyStages: ["JSS", "SSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3", "SS1", "SS2", "SS3"] },
  { id: "ng-jss-phe", name: "Physical and Health Education", slug: "physical-and-health-education", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-social-citizenship", name: "Social and Citizenship Studies", slug: "social-and-citizenship-studies", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },
  { id: "ng-jss-solar-pv", name: "Solar Photovoltaic Installation and Maintenance", slug: "solar-photovoltaic-installation-and-maintenance", keyStages: ["JSS"], availableClassLevels: ["JSS1", "JSS2", "JSS3"] },

  { id: "ng-ss-agricultural-science", name: "Agricultural Science", slug: "agricultural-science", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-beauty", name: "Beauty and Cosmetology", slug: "beauty-and-cosmetology", keyStages: ["SSS"], availableClassLevels: ["SS2", "SS3"] },
  { id: "ng-ss-biology", name: "Biology", slug: "biology", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-catering", name: "Catering and Craft Practice", slug: "catering-and-craft-practice", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-chemistry", name: "Chemistry", slug: "chemistry", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-crs", name: "Christian Religious Studies", slug: "christian-religious-studies", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-citizenship", name: "Citizenship and Heritage Studies", slug: "citizenship-and-heritage-studies", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-commerce", name: "Commerce", slug: "commerce", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-computer-repairs", name: "Computer Hardware and GSM Repairs", slug: "computer-hardware-and-gsm-repairs", keyStages: ["SSS"], availableClassLevels: ["SS2", "SS3"] },
  { id: "ng-ss-economics", name: "Economics", slug: "economics", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-fashion", name: "Fashion Design and Garment Making", slug: "fashion-design-and-garment-making", keyStages: ["SSS"], availableClassLevels: ["SS2", "SS3"] },
  { id: "ng-ss-accounting", name: "Financial Accounting", slug: "financial-accounting", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-food-nutrition", name: "Food and Nutrition", slug: "food-and-nutrition", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-further-maths", name: "Further Mathematics", slug: "further-mathematics", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-geography", name: "Geography", slug: "geography", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-government", name: "Government", slug: "government", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-horticulture", name: "Horticulture and Crop Production", slug: "horticulture-and-crop-production", keyStages: ["SSS"], availableClassLevels: ["SS2", "SS3"] },
  { id: "ng-ss-literature", name: "Literature in English", slug: "literature-in-english", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-livestock", name: "Livestock Farming", slug: "livestock-farming", keyStages: ["SSS"], availableClassLevels: ["SS2", "SS3"] },
  { id: "ng-ss-marketing", name: "Marketing", slug: "marketing", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-mathematics", name: "Mathematics", slug: "mathematics", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-physics", name: "Physics", slug: "physics", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-solar-pv", name: "Solar Photovoltaic Installation and Maintenance", slug: "solar-photovoltaic-installation-and-maintenance", keyStages: ["SSS"], availableClassLevels: ["SS2", "SS3"] },
  { id: "ng-ss-technical-drawing", name: "Technical Drawing", slug: "technical-drawing", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
  { id: "ng-ss-visual-arts", name: "Visual Arts", slug: "visual-arts", keyStages: ["SSS"], availableClassLevels: ["SS1", "SS2", "SS3"] },
];
