import type { Product } from "./data";

// Everything seasonal lives here. Set SEASON_ON to false in January and the
// site reads as the plain brand site.

export interface SeasonCopy {
  scriptTitle: string; // hero script line
  lead: string; // hero paragraph
  barPrefix: string | null; // first line of the season bar; the bar adds the date in <strong>. null = no first line
  cakes: { eyebrow: string; title: (p: Product) => string; sub: (p: Product) => string };
  placardLine: string | null; // last line of the placard; null = none
  hampers: { eyebrow: string; title: string; sub: string };
  cardPlaceholder: string;
}

const WORDS = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

const sizeWord = (n: number) => (n >= 2 && n <= 10 ? WORDS[n] : String(n));

export const CHRISTMAS: SeasonCopy = {
  scriptTitle: "Christmas with Queensgallery",
  lead: "Rich fruity Christmas cakes and generous hampers, baked to order in Ile-Ife and delivered to your door or theirs.",
  barPrefix: "Now showing: Christmas 2026. Orders close",
  cakes: {
    eyebrow: "The Christmas cake",
    title: (p) => {
      const n = p.options.length;
      if (n === 1) return p.name;
      if (n === 3) return "One recipe, three sizes.";
      return `One recipe, ${sizeWord(n)} sizes.`;
    },
    sub: () => "Dark, moist and generously fruited. The cake is drawn to scale: pick a size and watch it change.",
  },
  placardLine: "Christmas 2026",
  hampers: {
    eyebrow: "The Christmas hampers",
    title: "Hampers, packed for giving",
    sub: "A Christmas pantry with our fruit cake at its heart, wrapped and finished with a bow.",
  },
  cardPlaceholder: "Merry Christmas! With love from…",
};

export const OFF_SEASON: SeasonCopy = {
  scriptTitle: "Queensgallery, Ile-Ife",
  lead: "Cakes, hampers, breakfasts and small chops, baked to order in Ile-Ife and delivered to your door or theirs.",
  barPrefix: null,
  cakes: {
    eyebrow: "Cakes",
    title: (p) => p.name,
    sub: (p) => p.blurb,
  },
  placardLine: null,
  hampers: {
    eyebrow: "Hampers",
    title: "Hampers, packed for giving",
    sub: "Wrapped and finished with a bow.",
  },
  cardPlaceholder: "With love from…",
};

export const SEASON_ON = true; // false = off-season
export const copy: SeasonCopy = SEASON_ON ? CHRISTMAS : OFF_SEASON;
export const SHOW_YEAR_ROUND = true; // the "In the kitchen all year" section; awaiting the owner's yes
