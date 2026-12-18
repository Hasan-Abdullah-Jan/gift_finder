export type Relation =
  | 'partner' | 'mother' | 'father' | 'sibling' | 'child' | 'grandparent'
  | 'relative' | 'friend' | 'colleague' | 'boss' | 'client';

export type Pronoun = 'she' | 'he' | 'they';

export type Vibe =
  | 'romantic' | 'playful' | 'elegant' | 'sentimental' | 'practical'
  | 'adventurous' | 'cozy' | 'luxurious' | 'creative' | 'minimalist' | 'traditional';

/** Fixed calendar holidays a person can opt into. */
export type HolidayKey =
  | 'eid-fitr' | 'eid-adha' | 'diwali' | 'christmas' | 'valentines'
  | 'mothers-day' | 'fathers-day' | 'new-year';

/** Month (1-12) and day; year is optional (used to show age / years together). */
export interface MonthDay { m: number; d: number; y?: number }

export interface CustomOccasion { id: string; label: string; date: MonthDay }

/** Something the person said they wanted — surfaced at the right moment. */
export interface Whisper { id: string; text: string; at: string; done?: boolean }

export interface Person {
  id: string;
  name: string;
  relation: Relation;
  pronoun: Pronoun;
  birthday?: MonthDay;
  anniversary?: MonthDay;
  holidays: HolidayKey[];
  custom: CustomOccasion[];
  interests: string[];
  vibes: Vibe[];
  avoid: string[];
  likes: { surprises?: boolean; personalized?: boolean; experiences?: boolean; practical?: boolean };
  budget: { min: number; max: number };
  /** Preferred days between "just because" gifts; 0 = occasions only. */
  cadence: number;
  city?: string;
  whispers: Whisper[];
  /** Concept ids the user said are not right for this person. */
  dismissed: string[];
  /** Profile questions already answered or skipped. */
  asked?: string[];
  createdAt: string;
}

export type Reaction = 'loved' | 'liked' | 'meh';

export interface GiftRecord {
  id: string;
  personId: string;
  title: string;
  conceptId?: string;
  date: string; // ISO date
  occasion?: string;
  price?: number;
  reaction?: Reaction;
  note?: string;
}

export interface Listing {
  url: string; merchant: string; price: number; checkedAt: string;
  /** Set when the listing came live from a marketplace. */
  title?: string; image?: string; currency?: string; source?: 'ebay' | 'etsy';
}

export interface ShortlistItem {
  id: string;
  personId: string;
  conceptId: string;
  addedAt: string;
  listing?: Listing;
}

export interface Settings {
  currency: string;
  region: 'PK' | 'AE' | 'GB' | 'US' | 'IN' | 'OTHER';
  reminders: number[]; // days before an occasion
  notify: boolean;
  horizon: number; // days shown on home
  /** Your name, signed on cards. */
  yourName?: string;
}

export interface AppState {
  v: 1;
  people: Person[];
  history: GiftRecord[];
  shortlist: ShortlistItem[];
  settings: Settings;
  /** occasion keys already notified today, to avoid repeats */
  notified: string[];
}
