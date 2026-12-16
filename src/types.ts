/** How sure we are. "family" means a relative said so; "weak" means the link still needs a record. */
export type LinkGrade = "family" | "published" | "weak";
export type Confidence = "documented" | "probable" | "tradition" | "speculative";

export interface Life { date?: string | null; place?: string | null }

export interface Photo { src: string; alt: string; credit: string; url?: string }

export interface Person {
  id: string;
  given: string;
  surname: string;
  sex?: string;
  birth?: Life | null;
  death?: Life | null;
  living?: boolean;
  father?: string | null;
  mother?: string | null;
  /** How sure the link from this person to their parents is. */
  link?: { grade: LinkGrade; note?: string };
  /** A relationship worked out by hand, shown only when the tree has no route to this person. */
  relation?: string;
  notes?: string | null;
  photo?: Photo;
}

export interface Claim {
  id: string;
  when: string;
  text: string;
  confidence: Confidence;
  place?: string;
  people: string[];
  sources: string[];
}

export interface Source { title: string; author?: string; year?: string; url?: string; where?: string; note?: string }

export interface Family {
  title: string;
  subject: string;
  /** True for the made-up family that ships with the app. */
  sample?: boolean;
  people: Person[];
  marriages: { people: string[]; date?: string; place?: string }[];
  claims: Claim[];
  sources: Record<string, Source>;
}
