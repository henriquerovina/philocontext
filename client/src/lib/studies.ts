import { AnalysisResult, ConceptGuide } from '../types/api';
import { apiFetch, errorMessage } from './api';
import { getSession, signOut } from './auth';

const STUDIES_KEY = 'philocontext.saved-studies';
const COMPILATIONS_KEY = 'philocontext.study-compilations';
const IMPORTED_KEY = 'philocontext.imported-for';
const STUDIES_EVENT = 'philocontext:studies-changed';

function notifyStudiesChanged(): void {
  window.dispatchEvent(new Event(STUDIES_EVENT));
}

export function onStudiesChange(listener: () => void): () => void {
  window.addEventListener(STUDIES_EVENT, listener);
  return () => window.removeEventListener(STUDIES_EVENT, listener);
}

export interface SavedStudy {
  id: string;
  title: string;
  author: string;
  work: string;
  savedAt: string;
  concepts: ConceptGuide[];
}

export interface StudyCompilation {
  id: string;
  name: string;
  createdAt: string;
  studyIds: string[];
}

export interface Library {
  studies: SavedStudy[];
  compilations: StudyCompilation[];
}

// Signed out, studies live in this browser. Signed in, they live in the account.

function read<T>(key: string): T[] {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]): void {
  localStorage.setItem(key, JSON.stringify(value));
}

const local = {
  library(): Library {
    return { studies: read<SavedStudy>(STUDIES_KEY), compilations: read<StudyCompilation>(COMPILATIONS_KEY) };
  },
  saveStudy(study: SavedStudy) {
    write(STUDIES_KEY, [study, ...read<SavedStudy>(STUDIES_KEY)]);
  },
  deleteStudy(id: string) {
    write(STUDIES_KEY, read<SavedStudy>(STUDIES_KEY).filter((study) => study.id !== id));
    write(
      COMPILATIONS_KEY,
      read<StudyCompilation>(COMPILATIONS_KEY).map((compilation) => ({
        ...compilation,
        studyIds: compilation.studyIds.filter((studyId) => studyId !== id),
      }))
    );
  },
  createCompilation(compilation: StudyCompilation) {
    write(COMPILATIONS_KEY, [compilation, ...read<StudyCompilation>(COMPILATIONS_KEY)]);
  },
  deleteCompilation(id: string) {
    write(COMPILATIONS_KEY, read<StudyCompilation>(COMPILATIONS_KEY).filter((compilation) => compilation.id !== id));
  },
};

async function remote<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  const response = await apiFetch(path, { ...init, headers });
  if (response.status === 401) signOut();
  if (!response.ok) throw new Error(await errorMessage(response, 'Something went wrong with your saved studies.'));
  return response.json();
}

const signedIn = () => getSession() !== null;

export async function loadLibrary(): Promise<Library> {
  return signedIn() ? remote<Library>('/api/library') : local.library();
}

export async function saveStudy(result: AnalysisResult): Promise<SavedStudy | null> {
  const concepts = result.exam_study_guide?.concepts ?? [];
  if (concepts.length === 0) return null;

  const study: SavedStudy = {
    id: crypto.randomUUID(),
    title: `${result.metadata.author} - ${result.metadata.work}`,
    author: result.metadata.author,
    work: result.metadata.work,
    savedAt: new Date().toISOString(),
    concepts,
  };
  let saved = study;
  if (signedIn()) saved = await remote<SavedStudy>('/api/studies', { method: 'POST', body: JSON.stringify(study) });
  else local.saveStudy(study);
  notifyStudiesChanged();
  return saved;
}

export async function deleteStudy(id: string): Promise<void> {
  if (signedIn()) await remote(`/api/studies/${id}`, { method: 'DELETE' });
  else local.deleteStudy(id);
  notifyStudiesChanged();
}

export async function createCompilation(name: string, studyIds: string[]): Promise<StudyCompilation> {
  const compilation: StudyCompilation = {
    id: crypto.randomUUID(),
    name,
    createdAt: new Date().toISOString(),
    studyIds: [...new Set(studyIds)],
  };
  let created = compilation;
  if (signedIn()) created = await remote<StudyCompilation>('/api/compilations', { method: 'POST', body: JSON.stringify(compilation) });
  else local.createCompilation(compilation);
  notifyStudiesChanged();
  return created;
}

export async function deleteCompilation(id: string): Promise<void> {
  if (signedIn()) await remote(`/api/compilations/${id}`, { method: 'DELETE' });
  else local.deleteCompilation(id);
  notifyStudiesChanged();
}

export function conceptsForStudies(studies: SavedStudy[], studyIds: string[]): ConceptGuide[] {
  const byId = new Map(studies.map((study) => [study.id, study]));
  return studyIds.flatMap((id) => byId.get(id)?.concepts ?? []);
}

/**
 * Right after signing in, offer to copy this browser's studies into the account.
 * Asked once per account; the local copies are left untouched either way.
 */
export async function offerLocalImport(): Promise<void> {
  const email = getSession()?.user.email;
  if (!email) return;
  const asked = read<string>(IMPORTED_KEY);
  if (asked.includes(email)) return;

  const { studies, compilations } = local.library();
  if (studies.length === 0 && compilations.length === 0) return;

  const count = studies.length;
  if (window.confirm(`Add the ${count} ${count === 1 ? 'study' : 'studies'} saved in this browser to your account?`)) {
    await remote('/api/library/import', { method: 'POST', body: JSON.stringify({ studies, compilations }) });
    notifyStudiesChanged();
  }
  write(IMPORTED_KEY, [...asked, email]);
}
