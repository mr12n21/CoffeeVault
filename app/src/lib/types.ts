export interface CustomField {
  label: string;
  value: string;
}

export interface Bean {
  id: string;
  name: string;
  roaster: string;
  origin: string;
  region: string;
  variety: string;
  process: string;
  roastLevel: string;
  roastDate: string; // YYYY-MM-DD or ""
  altitude: string;
  tastingNotes: string;
  notes: string;
  extra: CustomField[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A physical vial in the freezer. `code` is the user's own label (e.g. "07", "A3"). */
export interface Tube {
  id: string;
  code: string;
  note: string;
  createdAt: string;
}

/** One filling of a tube. A tube is occupied while it has an entry with removedAt === null. */
export interface FreezerEntry {
  id: string;
  tubeId: string;
  beanId: string;
  grams: number | null;
  frozenAt: string; // YYYY-MM-DD
  removedAt: string | null; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  beanId: string | null;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface Photo {
  id: string;
  beanId: string;
  blob: Blob;
  createdAt: string;
}

export interface Backup {
  app: "coffeevault";
  version: 1;
  exportedAt: string;
  beans: Bean[];
  tubes: Tube[];
  entries: FreezerEntry[];
  notes: Note[];
}
