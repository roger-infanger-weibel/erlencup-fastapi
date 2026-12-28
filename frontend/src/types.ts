export interface ErlencupRow {
  Date: string;
  Year: number;
  Quarter: string;
  TypeRaw: string;
  Type: string;
  Win: string; // "P" or "R" or other
  Specials: string;
  Winpoint: number;
}

export interface SheetDay {
  date: string;
  P: number[];
  R: number[];
  bonus: string;
  special: string;
}

export type Sheets = Record<string, {
  days: SheetDay[];
  sheetTotal: { P: number; R: number };
  dbTotal: { P: number; R: number };
  differences: { date: string; sheet: string; db: string }[];
}>;
