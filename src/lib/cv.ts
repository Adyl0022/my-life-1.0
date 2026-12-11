// CV / resume: typed in simple boxes, printed as a clean A4 page in English. Three designs: Clean, Sidebar (with a photo) and Professional.
// Everything stays on the phone (ml_cvs). Nothing is checked online and nothing is invented: only what the person types is printed.
export type CvDesign = 'clean' | 'sidebar' | 'executive';
export type Job = { id: string; role: string; org: string; place: string; from: string; to: string; points: string };
export type Edu = { id: string; school: string; course: string; from: string; to: string; note: string };
export type Cv = {
  id: string; design: CvDesign; photo: string; accent: string; name: string; headline: string; phone: string; email: string; address: string; link: string;
  summary: string; jobs: Job[]; edu: Edu[]; skills: string; langs: string; certs: string; refs: string; made: number;
};
export const CV_DESIGNS: { k: CvDesign; n: string; sub: string }[] = [
  { k: 'clean', n: 'Clean', sub: 'Black and white, centred name, thin lines. No colour needed' },
  { k: 'sidebar', n: 'Sidebar', sub: 'Dark band on top, grey side column and a round photo' },
  { k: 'executive', n: 'Professional', sub: 'One column, serif letters, a thin line under each heading' },
];
export const CV_ACCENTS = ['#2f3b52', '#1f4e5f', '#5a2a3c', '#2c5530', '#3a3a3a'];
export const designOf = (c: { design: string }): CvDesign => (c.design === 'sidebar' || c.design === 'executive' ? c.design : 'clean');
export const HEADS = { profile: 'About me', jobs: 'Work experience', edu: 'Education', skills: 'Skills', langs: 'Languages', certs: 'Certificates and courses', refs: 'References', now: 'Present' };
let seq = 0;
const uid = () => Date.now().toString(36) + '-' + (seq++) + Math.random().toString(36).slice(2, 5);
export const newJob = (): Job => ({ id: uid(), role: '', org: '', place: '', from: '', to: '', points: '' });
export const newEdu = (): Edu => ({ id: uid(), school: '', course: '', from: '', to: '', note: '' });
export function newCv(from?: Partial<Cv>): Cv {
  return { id: uid(), design: 'clean', photo: '', accent: CV_ACCENTS[0], name: '', headline: '', phone: '', email: '', address: '', link: '', summary: '', jobs: [newJob()], edu: [newEdu()], skills: '', langs: '', certs: '', refs: '', made: Date.now(), ...(from || {}) };
}
export const copyCv = (c: Cv): Cv => ({ ...c, id: uid(), made: Date.now(), jobs: c.jobs.map((j) => ({ ...j, id: uid() })), edu: c.edu.map((e) => ({ ...e, id: uid() })) });
/** Entries with nothing typed are left out of the page. */
export const usedJobs = (c: Cv) => c.jobs.filter((j) => j.role.trim() || j.org.trim());
export const usedEdu = (c: Cv) => c.edu.filter((e) => e.school.trim() || e.course.trim());
/** A list typed with commas or one per line. */
export const listOf = (s: string) => String(s || '').split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
export const linesOf = (s: string) => String(s || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
/** "Jan 2022 – Present", "2019 – 2021", or one date, or nothing. */
export const spanOf = (from: string, to: string) => { const a = from.trim(), b = to.trim(); return a && b ? a + ' – ' + b : a ? a + ' – ' + HEADS.now : b; };
export function cvIssues(c: Cv): string[] {
  const o: string[] = [];
  if (!c.name.trim()) o.push('Type your name.');
  if (!c.phone.trim() && !c.email.trim()) o.push('Type a phone number or an e-mail, so people can reach you.');
  if (!c.summary.trim() && !usedJobs(c).length && !usedEdu(c).length && !listOf(c.skills).length) o.push('Add something to show: your experience, education or skills.');
  return o;
}
export const cvFileName = (ext: string) => 'CV-my-life-export' + ext;
export const cvSearch = (all: Cv[], q: string) => { const t = q.trim().toLowerCase(); return t ? all.filter((x) => (x.name + ' ' + x.headline).toLowerCase().includes(t)) : all; };
/** The square part of a photo that is kept, as a start point and a side. A portrait keeps the upper part (faces are near the top), a wide photo keeps the middle. */
export function squareCrop(w: number, h: number): { originX: number; originY: number; size: number } {
  const size = Math.max(1, Math.min(w, h)); return { originX: Math.round((w - size) / 2), originY: h > w ? Math.round((h - size) * 0.28) : 0, size };
}
