// How the Privacy Policy and Terms are grouped in the reader. Sections are chosen by their position in legal.ts (English and Bahasa Melayu share the same order). A section that is in no group still shows, under "More".
export type Icon = 'phone' | 'heart' | 'spark' | 'ban' | 'trash' | 'doc' | 'folder' | 'chat' | 'family' | 'lock' | 'tag' | 'info' | 'scale' | 'user';
export type Glance = { icon: Icon; c: [string, string]; en: string; ms: string; to: number };
export type Cat = { k: string; icon: Icon; c: [string, string]; en: string; ms: string; subEn: string; subMs: string; ids: number[] };

export const PRIVACY_GLANCE: Glance[] = [
  { icon: 'phone', c: ['#5b8cff', '#3b6bff'], en: 'Your data is saved on your phone first, encrypted', ms: 'Data anda disimpan dahulu di telefon, dienkripsi', to: 4 },
  { icon: 'heart', c: ['#ff7aa8', '#e8508a'], en: 'Health and faith records sync only if you say yes', ms: 'Rekod kesihatan dan agama hanya disync jika anda setuju', to: 6 },
  { icon: 'spark', c: ['#b794ff', '#8b5cf6'], en: 'AI sends data out only when you choose to use it', ms: 'AI hanya menghantar data keluar bila anda memilih menggunakannya', to: 35 },
  { icon: 'ban', c: ['#ff9a7a', '#f0654f'], en: 'No ads, no selling, no tracking', ms: 'Tiada iklan, tiada jualan data, tiada penjejakan', to: 5 },
  { icon: 'trash', c: ['#ff6b6b', '#d93a3a'], en: 'Delete your account and data any time', ms: 'Padam akaun dan data anda bila-bila masa', to: 43 },
];
export const PRIVACY_CATS: Cat[] = [
  { k: 'collect', icon: 'doc', c: ['#5b8cff', '#3b6bff'], en: 'Data we collect', ms: 'Data yang kami kumpul', subEn: 'What we store and what is optional', subMs: 'Apa yang disimpan dan apa yang pilihan', ids: [1, 2, 3, 4, 10] },
  { k: 'health', icon: 'heart', c: ['#ff7aa8', '#e8508a'], en: 'Health and faith data', ms: 'Data kesihatan dan agama', subEn: 'Sync choice, Health Connect, Quran', subMs: 'Pilihan sync, Health Connect, Quran', ids: [6, 11, 12, 21, 22, 23, 30, 31, 37] },
  { k: 'ai', icon: 'spark', c: ['#34d3a0', '#12a58a'], en: 'AI Studio', ms: 'AI Studio', subEn: 'Read with AI, translate, PDF tools', subMs: 'Read with AI, terjemah, alat PDF', ids: [16, 25, 26, 27, 28] },
  { k: 'asst', icon: 'chat', c: ['#b794ff', '#8b5cf6'], en: 'Assistant and AI answers', ms: 'Assistant dan jawapan AI', subEn: 'Voice, Online AI, your language', subMs: 'Suara, Online AI, bahasa anda', ids: [15, 24, 29, 35, 36] },
  { k: 'docs', icon: 'folder', c: ['#ffb454', '#f08a24'], en: 'Documents and records', ms: 'Dokumen dan rekod', subEn: 'Papers, files, collection, vehicle', subMs: 'Dokumen, fail, koleksi, kenderaan', ids: [13, 14, 17, 18, 19] },
  { k: 'plan', icon: 'family', c: ['#34c8f0', '#1e9be0'], en: 'Planner, family and notes', ms: 'Planner, keluarga dan nota', subEn: 'Family, reminders, Watchlist, Memories', subMs: 'Keluarga, peringatan, Watchlist, Memories', ids: [7, 8, 9, 20, 32, 33, 34] },
  { k: 'safe', icon: 'lock', c: ['#8fa8c0', '#5f7a96'], en: 'Your data and your rights', ms: 'Data dan hak anda', subEn: 'Security, keeping, deleting, rights', subMs: 'Keselamatan, tempoh simpan, padam, hak', ids: [5, 38, 42, 43, 44, 45] },
  { k: 'prov', icon: 'tag', c: ['#ff9a7a', '#f0654f'], en: 'Services and purchases', ms: 'Perkhidmatan dan pembelian', subEn: 'Providers, subscriptions, feedback', subMs: 'Penyedia, langganan, maklum balas', ids: [39, 40, 41] },
  { k: 'about', icon: 'info', c: ['#6fe3d2', '#2fb8a8'], en: 'About this policy', ms: 'Tentang dasar ini', subEn: 'Who we are, changes, contact', subMs: 'Siapa kami, perubahan, hubungi', ids: [0, 46, 47] },
];

export const TERMS_GLANCE: Glance[] = [
  { icon: 'user', c: ['#5b8cff', '#3b6bff'], en: 'You must be 18 or older to create an account', ms: 'Anda mesti berumur 18 tahun ke atas untuk buat akaun', to: 1 },
  { icon: 'doc', c: ['#34d3a0', '#12a58a'], en: 'Everything you add belongs to you', ms: 'Semua yang anda tambah milik anda', to: 2 },
  { icon: 'spark', c: ['#b794ff', '#8b5cf6'], en: 'AI answers and money figures are a guide, not advice', ms: 'Jawapan AI dan angka wang hanyalah panduan, bukan nasihat', to: 4 },
  { icon: 'trash', c: ['#ff6b6b', '#d93a3a'], en: 'You can delete your account at any time', ms: 'Anda boleh padam akaun bila-bila masa', to: 1 },
];
export const TERMS_CATS: Cat[] = [
  { k: 'use', icon: 'user', c: ['#5b8cff', '#3b6bff'], en: 'Using the app', ms: 'Menggunakan app', subEn: 'Account, your content, the Assistant', subMs: 'Akaun, kandungan anda, Assistant', ids: [0, 1, 2, 3, 4, 5] },
  { k: 'money', icon: 'scale', c: ['#ffb454', '#f08a24'], en: 'Money, risk and changes', ms: 'Wang, risiko dan perubahan', subEn: 'Figures, subscriptions, no warranty', subMs: 'Angka, langganan, tiada jaminan', ids: [6, 7, 8, 9] },
];
