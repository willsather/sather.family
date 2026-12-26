export type PersonFactKey = "name" | "birth" | "death" | "occupation";
export type PersistedFactStatus = "confirmed" | "likely" | "needs_check";
export type FactVerificationMap = Partial<
  Record<PersonFactKey, PersistedFactStatus>
>;

export interface Person {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  maidenName: string | null;
  nickname: string | null;
  sex: string;
  isLiving: boolean;
  birthYear: number | null;
  birthMonth: number | null;
  birthDay: number | null;
  birthDateText: string | null;
  birthDateApprox: boolean;
  birthPlace: string | null;
  birthCountry: string | null;
  birthLat: number | null;
  birthLng: number | null;
  deathYear: number | null;
  deathMonth: number | null;
  deathDay: number | null;
  deathDateText: string | null;
  deathDateApprox: boolean;
  deathPlace: string | null;
  deathCountry: string | null;
  deathLat: number | null;
  deathLng: number | null;
  burialPlace: string | null;
  burialLat: number | null;
  burialLng: number | null;
  occupation: string | null;
  avatarUrl: string | null;
  story: string | null;
  notes: string | null;
  confidence: string;
  factVerifications: FactVerificationMap;
  familySide: string;
}

export interface ParentChildLink {
  parentId: string;
  childId: string;
  relationshipType: string;
  confidence: string;
}

export interface UnionLink {
  id: string;
  person1Id: string;
  person2Id: string;
  status: string;
  startYear: number | null;
  startMonth: number | null;
  startDay: number | null;
  startDateText: string | null;
  startPlace: string | null;
  endYear: number | null;
  endDateText: string | null;
  notes: string | null;
  confidence: string;
}

export interface LifeEvent {
  id: string;
  personId: string;
  eventType: string;
  title: string;
  year: number | null;
  month: number | null;
  day: number | null;
  dateText: string | null;
  place: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  description: string | null;
  sortOrder: number;
}

export interface Artifact {
  id: string;
  title: string;
  description: string | null;
  artifactType: string;
  blobUrl: string | null;
  blobPathname: string | null;
  mimeType: string;
  width: number | null;
  height: number | null;
  year: number | null;
  dateText: string | null;
  place: string | null;
  repository: string | null;
  transcription: string | null;
  translation: string | null;
  analysis: string | null;
  sourceUrl: string | null;
  personIds: string[];
}

export interface SourceCitation {
  id: string;
  personId: string | null;
  artifactId: string | null;
  title: string;
  repository: string | null;
  citation: string | null;
  url: string | null;
  verified: boolean;
}

export interface FamilyArchive {
  people: Person[];
  parentChild: ParentChildLink[];
  unions: UnionLink[];
  lifeEvents: LifeEvent[];
  artifacts: Artifact[];
  sources: SourceCitation[];
  storageMode: "postgres" | "seed";
}
