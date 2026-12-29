import { QA_DATA } from './qaData';
import { plain } from './friend';

// Everyday questions with a written answer (qaData.ts). A question does not have to be typed word for word: both sides are
// cut down to their main words, with Bahasa Malaysia and English words for the same thing treated as one, and compared.
// It only answers when the two are close; everything else goes on to the rest of the Assistant.
type Item = { e: string; m: string; qs: Set<string>[] };

// Words that carry no meaning of their own here.
const STOP = new Set(('a an the i me my we our you your it its this that these those is are am be been being do does did can could should would will may might to of for in on at by with from and or so if when while some any more most very really just also about into out up as than then there here how what which way ways good best simple easy practical useful usually generally '
  + 'saya aku awak kita kami dia mereka yang untuk dengan di ke dari daripada pada dan atau jika kalau bila apabila semasa ketika ini itu ni tu nie la lah je pun ke kah ya ye eh weh boleh bole nak hendak mahu patut perlu harus akan sudah dah telah sedang tengah masih apa macam mana bagaimana cara tips tip petua sesuatu secara lebih sangat agak jadi menjadi buat bagi beri berikan tolong bantu help please tell give get become make have has want need ada adalah ialah supaya agar sama sebagai dalam luar satu '
  + 'suggest cadang cadangkan cadangan idea ideas contoh example examples biasanya biasa mudah senang simple elok baik bagus').split(' '));
// Different words, one meaning. Left of the colon is what each of the words is read as.
const SAME_WORD: Record<string, string> = {};
('why:kenapa,mengapa,kenape,knapa,asal,sbb|diff:difference,differences,beza,perbezaan,bezakan,versus,vs|howmuch:berapa,much,many|reduce:kurang,kurangkan,mengurangkan,pengurangan,lower,cut,decrease,jimat,jimatkan,menjimatkan,berjimat,save2|improve:perbaiki,memperbaiki,betulkan,baiki,membaiki,tingkat,tingkatkan,meningkatkan,better|manage:urus,uruskan,mengurus,menguruskan,handle,hadapi,menghadapi,deal,atasi,mengatasi,overcome|choose:pilih,memilih,pick|check:semak,menyemak,periksa,verify|prepare:sedia,sediakan,bersedia,menyediakan,prepare,persediaan,preparing|plan:rancang,merancang,rancangan,pelan,planning|organise:organize,susun,menyusun,kemas,mengemas,tidy|create:cipta,mencipta,bina,membina,build|write:tulis,menulis|learn:belajar,study,studying,ulangkaji|remember:ingat,mengingati,ingati|avoid:elak,elakkan,mengelak,mengelakkan,prevent,stop,berhenti,henti|protect:lindungi,melindungi|compare:banding,bandingkan,membandingkan|money:duit,wang|expense:belanja,perbelanjaan,expenses,spending,spend|save:simpan,menyimpan,simpanan,saving,savings|debt:hutang|loan:pinjaman|budget:bajet|phone:telefon,fon,handphone,hp,smartphone|battery:bateri|drain:habis,susut,draining,drains|fast:cepat,laju,quickly,faster,slow2|slow:lembap,perlahan,lag|laptop:komputer,riba,computer,pc|photo:foto,gambar,photos,pictures|backup:sandaran,sandarkan,back|storage:storan,memori,memory,ruang,space|app:aplikasi,apps|password:laluan,katalaluan|hack:hacked,godam,digodam|scam:phishing,penipuan,tipu,pancingan|safe:selamat,keselamatan,safety,secure,securely,safely|sleep:tidur|tired:letih,penat,mengantuk|stress:stres,tekanan,pressure|water:air|drink:minum|exercise:senaman,bersenam,fitness,kecergasan,workout|food:makanan,makan,meal,meals|cook:masak,memasak,cooking|recipe:resipi,resepi|vegetable:sayur,vegetables|breakfast:sarapan|lunch:tengahari|dinner:malam2|healthy:sihat,health,kesihatan|habit:tabiat,amalan,habits|routine:rutin|morning:pagi|daily:harian,seharian,everyday,day|weekly:mingguan,minggu,week|monthly:bulanan|time:masa|work:kerja,bekerja,job,office,pejabat|interview:temuduga,temu,duga|resume:cv|boss:manager,pengurus,bos|feedback:maklum,balas|team:pasukan|family:keluarga|friend:kawan,rakan,friends|sad:sedih|angry:marah|disagree:gaduh,bergaduh,selisih,berselisih,disagreement,disagreements,perselisihan,argument|apologise:apologize,maaf|listen:dengar,mendengar,listener,pendengar|boundary:batas,boundaries,sempadan|travel:melancong,perjalanan,trip,percutian,holiday,bercuti,vacation|pack:bawa,membawa,packing|home:rumah,house,household|room:bilik|clean:bersih,bersihkan,cleaning,pembersihan|electricity:elektrik,api|document:dokumen,documents|waste:buang,pembaziran,membazir,bazir|plastic:plastik|recycle:kitar,recycled,recyclable|reusable:guna|goal:matlamat,goals,target|decision:keputusan|task:tugas,tugasan,tasks|buy:beli,membeli,buying|refund:pulang,pulangan|damaged:rosak|late:lewat,lambat|warranty:waranti|subscribe:langgan,melanggan,subscribing,subscription,langganan|film:filem,movie,movies|book:buku,books|game:permainan,games,main2|hobby:hobi|music:muzik,lagu|draw:lukis,melukis,drawing|story:cerita|confidence:keyakinan,confident,yakin|mistake:silap,kesilapan|future:depan|compare2:comparing|sky:langit|blue:biru|rain:hujan|season:musim,seasons|earthquake:gempa|ice:ais|float:terapung,apung,timbul|airplane:kapal,pesawat,airplanes,plane,flight2|terbang:fly|weather:cuaca|climate:iklim|vaccine:vaksin,vaccines|solar:suria|update:kemaskini,updates|permission:kebenaran,permissions|website:web,laman,site|code:kod|error:ralat|debug:nyahpepijat,menyahpepijat|ai:kecerdasan,buatan|answer:jawapan,jawab|student:pelajar,students|exam:peperiksaan,exams|note:nota,notes|vocabulary:vocab,perbendaharaan|schedule:jadual,timetable|checklist:senarai|hotel:penginapan|budget2:kos|sorry:minta').split('|').forEach((g) => { const [to, l] = g.split(':'); l.split(',').forEach((w) => (SAME_WORD[w] = to)); SAME_WORD[to] = SAME_WORD[to] || to; });
const PHRASE: [RegExp, string][] = [[/\bmacam ?mana\b|\bcamane\b|\bmcm ?mana\b/g, 'how'], [/\bkata laluan\b/g, 'password'], [/\btemu ?duga\b/g, 'interview'], [/\bkomputer riba\b/g, 'laptop'], [/\bdua faktor\b|\btwo factor\b|\b2 ?fa\b/g, 'twofactor'], [/\bmakan malam\b/g, 'dinner'], [/\btengah ?hari\b/g, 'lunch'], [/\bwi ?fi\b/g, 'wifi'], [/\bkemas ?kini\b/g, 'update'], [/\bmaklum balas\b/g, 'feedback'], [/\bkecerdasan buatan\b|\bartificial intelligence\b/g, 'ai']];
const stem = (w: string) => {
  if (SAME_WORD[w]) return SAME_WORD[w];
  let s = w.replace(/(nya|lah)$/, '');
  if (s.length > 6) s = s.replace(/^(meng|meny|mem|men|peng|peny|pem|pen|ber|ter|per|me)(?=[a-z]{4})/, '').replace(/(kan|an)$/, '');
  if (s.length > 5) s = s.replace(/(ing)$/, ''); if (s.length > 3) s = s.replace(/([^s])s$/, '$1');
  return SAME_WORD[s] || s;
};
export function mainWords(q: string): Set<string> {
  let s = ' ' + plain(q, false).replace(/\?/g, ' ') + ' ';
  PHRASE.forEach(([re, to]) => (s = s.replace(re, to)));
  return new Set(s.split(/\s+/).filter((w) => w && !STOP.has(w)).map(stem).filter((w) => w && !STOP.has(w)));
}

let ITEMS: Item[] | null = null; let DF: Map<string, number> = new Map(); let N = 0;
function load(): Item[] {
  if (ITEMS) return ITEMS; const out: Item[] = []; let c: Item | null = null;
  for (const ln of QA_DATA.split('\n')) {
    if (!ln) continue; const h = ln[0], v = ln.slice(2);
    if (h === 'q') { c = { e: '', m: '', qs: v.split(' | ').map(mainWords) }; out.push(c); } else if (c && h === 'e') c.e = v; else if (c && h === 'm') c.m = v;
  }
  out.forEach((it) => { const all = new Set<string>(); it.qs.forEach((x) => x.forEach((w) => all.add(w))); all.forEach((w) => DF.set(w, (DF.get(w) || 0) + 1)); });
  N = out.length; return (ITEMS = out);
}
// A rare word says more about the subject than a common one. A word none of the questions has counts in full.
const weight = (w: string) => Math.log(1 + N / (DF.get(w) || 1));
const sum = (s: Iterable<string>) => { let t = 0; for (const w of s) t += weight(w); return t; };

// Orders to the app and questions about the person's own records are not for this list.
const ORDER = /^(please |tolong )?(add|tambah|log|rekod|record|delete|padam|buang|remind|ingatkan|buka|open|set|tukar|translate|terjemah)\b/i;

// "How many hours did I sleep yesterday?" asks for the person's record, and a motorcycle battery is not a phone battery.
const OWN = /\b(berapa|how (much|many))\b.*\b(semalam|yesterday|hari ni|hari ini|today|minggu ni|bulan ni|this (week|month))\b|\b(motor|motosikal|motorcycle|kereta|car|kenderaan|vehicle)\b/i;

export function qaMatch(q: string): { score: number; e: string; m: string } | null {
  const t = String(q || '').trim(); if (!t || t.length > 200 || ORDER.test(t) || OWN.test(t)) return null;
  const items = load(); const a = mainWords(t); if (!a.size || a.size > 14) return null;
  const wa = sum(a); let best = 0, hit: Item | null = null;
  for (const it of items) for (const b of it.qs) {
    let n = 0, w = 0; for (const x of a) if (b.has(x)) { n++; w += weight(x); }
    // One shared word is enough only when it is all there is on both sides ("apa itu API").
    if (!n || (n < 2 && !(a.size === 1 && b.size === 1))) continue;
    const s = (2 * w) / (wa + sum(b)); if (s > best) { best = s; hit = it; }
  }
  return hit && best >= 0.74 ? { score: best, e: hit.e, m: hit.m } : null;
}
export function qaAnswer(q: string, ms: boolean): string {
  const h = qaMatch(q); return h ? (ms ? h.m : h.e) : '';
}
