import {
  Activity, Atom, BarChart3, BookOpen, BookText, Calculator, ChefHat, Church,
  Coins, Cpu, DraftingCompass, Dna, FlaskConical, GraduationCap, HeartPulse,
  History, House, Languages, Landmark, Leaf, Map, Mic2, Monitor, MoonStar,
  Music, Paintbrush, Palette, Scissors, Shirt, Smartphone, Sprout, Sun,
  Trophy, UtensilsCrossed, Wallet, Wheat, Zap, type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  mathematics: Calculator, "general-mathematics": Calculator, "further-mathematics": BarChart3,
  biology: Dna, chemistry: FlaskConical, physics: Atom, "basic-science": FlaskConical,
  "basic-science-and-technology": FlaskConical, "intermediate-science": Atom,
  "english-studies": BookText, "english-language": BookText, "literature-in-english": BookOpen,
  "nigerian-languages": Languages, "nigerian-language": Languages, arabic: Languages,
  "arabic-language": Languages, french: Languages,
  "nigerian-history": History, history: History, government: Landmark,
  "citizenship-and-heritage-studies": Landmark, "social-and-citizenship-studies": Landmark,
  "christian-religious-studies": Church, "islamic-studies": MoonStar,
  geography: Map, agriculture: Wheat, "horticulture-and-crop-production": Sprout,
  "livestock-farming": Leaf, "digital-technologies": Monitor, "basic-digital-literacy": Monitor,
  "computer-hardware-and-gsm-repairs": Smartphone, computing: Cpu,
  "technical-drawing": DraftingCompass, "visual-arts": Paintbrush,
  "cultural-and-creative-arts": Palette, music: Music, "pre-vocational-studies": GraduationCap,
  "physical-education": Activity, "physical-and-health-education": Trophy, "health-education": HeartPulse,
  accounting: Coins, economics: BarChart3, commerce: Wallet, marketing: Mic2, "business-studies": Wallet,
  "foods-and-nutrition": UtensilsCrossed, "catering-craft": ChefHat, "home-management": House,
  "beauty-and-cosmetology": Scissors, "fashion-design-and-garment-making": Shirt,
  "solar-photovoltaic-installation-and-maintenance": Sun, "electrical-installation": Zap,
};

export function LearnSubjectIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = icons[slug] ?? BookOpen;
  return <Icon className={className} aria-hidden="true" />;
}
