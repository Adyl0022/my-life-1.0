// My Life 1.0 "Read with AI": reads the words in one photo (handwriting too) with an AI that can see pictures, through OpenRouter.
// It uses the same OPENROUTER_API_KEY and the same daily limits as ai-chat (the ai_take function in the database).
// Optional secrets: OPENROUTER_VISION_MODELS  comma separated model ids that can read pictures, tried in order.
//                   GEMINI_API_KEY (Google AI Studio key) and GEMINI_MODEL (default gemini-flash-latest).
//                   READ_FIRST  gemini (default) or openrouter: which one is tried first. The other one is the backup.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out({ ok: false, why: 'method' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL')!; const sk = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const key = Deno.env.get('OPENROUTER_API_KEY');
    if (!key) return out({ ok: false, why: 'config' });
    const admin = createClient(url, sk, { auth: { persistSession: false } });
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await admin.auth.getUser(jwt);
    if (!u || !u.user) return out({ ok: false, why: 'auth' }, 401);

    const body = await req.json().catch(() => ({}));
    const ul = parseInt(Deno.env.get('AI_USER_DAILY') || '10', 10) || 10;
    const gl = parseInt(Deno.env.get('AI_GLOBAL_DAILY') || '40', 10) || 40;
    // How many uses this person has left today (the day follows Malaysia time, like the counters).
    const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
    const leftNow = async (): Promise<number> => {
      try { const { data: r } = await admin.from('ai_usage').select('n').eq('user_id', u.user.id).eq('day', today).maybeSingle(); return Math.max(0, ul - Number((r && r.n) || 0)); } catch (_e) { return ul; }
    };
    if (body.peek) return out({ ok: true, left: await leftNow(), limit: ul });
    const img = String(body.img || '').replace(/^data:image\/\w+;base64,/, '');
    if (!img || img.length > 3_500_000) return out({ ok: false, why: 'image' }, 400);

    const { data: t, error: te } = await admin.rpc('ai_take', { p_user: u.user.id, p_user_limit: ul, p_global_limit: gl });
    if (te) return out({ ok: false, why: 'busy', dbg: 'take' });
    if (t === 'user') return out({ ok: false, why: 'user_limit' });
    if (t === 'global') return out({ ok: false, why: 'global_limit' });

    const dbg: string[] = [];
    const prompt = 'Read this photo and copy out every word exactly as written, including handwriting. Keep the exact layout: the same line breaks, blank lines between paragraphs, indents and spaces at the start of lines, and the same punctuation, bullets and numbering. Do not explain, translate, summarise or add anything. If a word is unclear, write your best guess. Reply with the text only.';
    const viaOpenRouter = async (): Promise<string> => {
      const models = (Deno.env.get('OPENROUTER_VISION_MODELS') || 'openrouter/free').split(',').map((s) => s.trim()).filter(Boolean);
      for (const model of models) {
        const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 40000);
        try {
          const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST', signal: ctl.signal,
            headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'HTTP-Referer': 'https://adyl0022.github.io/my-life-1.0/', 'X-Title': 'My Life' },
            body: JSON.stringify({ model, max_tokens: 1500, temperature: 0, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + img } }] }] }),
          });
          clearTimeout(to);
          if (!r.ok) { dbg.push('o' + r.status + ':' + (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 70)); continue; }
          const j = await r.json();
          const text = String(j?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
          if (text) return text;
          dbg.push('o-empty');
        } catch (_e) { clearTimeout(to); dbg.push('o-err'); }
      }
      return '';
    };
    const geminiModels = async (gk: string): Promise<string[]> => {
      const own = (Deno.env.get('GEMINI_MODEL') || '').trim();
      const list: string[] = own ? [own] : [];
      try {
        const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': gk }, signal: ctl.signal });
        clearTimeout(to);
        if (r.ok) {
          const j = await r.json();
          const ver = (n: string) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || '0');
          const found = (j?.models || [])
            .filter((m: any) => (m?.supportedGenerationMethods || []).includes('generateContent'))
            .map((m: any) => String(m.name || '').replace(/^models\//, ''))
            .filter((n: string) => /flash/.test(n) && !/image|tts|live|audio|embed|robot|computer|native|exp|thinking|customtools|latest/.test(n))
            .sort((a: string, b: string) => (ver(b) - ver(a)) || (/lite/.test(a) ? 1 : 0) - (/lite/.test(b) ? 1 : 0) || (/preview/.test(a) ? 1 : 0) - (/preview/.test(b) ? 1 : 0));
          list.push(...found.slice(0, 3));
          if (!found.length) dbg.push('g-nolist');
        } else dbg.push('g-list' + r.status);
      } catch (_e) { dbg.push('g-list-err'); }
      list.push('gemini-flash-latest');
      return [...new Set(list)];
    };
    const viaGemini = async (): Promise<string> => {
      const gk = (Deno.env.get('GEMINI_API_KEY') || '').replace(/\s+/g, ''); if (!gk) { dbg.push('g-nokey'); return ''; }
      const models = (await geminiModels(gk)).slice(0, 4);
      // All the models are asked at the same time. The first one that answers wins, so one busy model never makes the user wait.
      const ctls: AbortController[] = [];
      const one = async (gm: string): Promise<string> => {
        const v = parseFloat((gm.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || '0');
        for (const think of v >= 3 ? ['level', 'none'] : v >= 2.5 ? ['budget', 'none'] : ['none']) {
          const ctl = new AbortController(); ctls.push(ctl); const to = setTimeout(() => ctl.abort(), 40000);
          try {
            const gen: Record<string, unknown> = { temperature: 0, maxOutputTokens: 3000 };
            if (think === 'level') gen.thinkingConfig = { thinkingLevel: 'low' };
            if (think === 'budget') gen.thinkingConfig = { thinkingBudget: 0 };
            const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + gm + ':generateContent', {
              method: 'POST', signal: ctl.signal,
              headers: { 'x-goog-api-key': gk, 'Content-Type': 'application/json' },
              body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: img } }] }], generationConfig: gen }),
            });
            clearTimeout(to);
            if (r.ok) {
              const j = await r.json();
              const g = String((j?.candidates?.[0]?.content?.parts || []).map((x: any) => x?.text || '').join('')).trim();
              if (g) return g;
              dbg.push('g-empty:' + gm);
              return '';
            }
            dbg.push('g' + r.status + ':' + gm + ':' + (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 40));
            if (r.status !== 400) return '';
          } catch (_e) { clearTimeout(to); dbg.push('g-err:' + gm + ':' + String((_e as any)?.name || '')); return ''; }
        }
        return '';
      };
      return await new Promise<string>((resolve) => {
        let left = models.length; if (!left) resolve('');
        for (const gm of models) {
          one(gm).then((t) => { if (t) { resolve(t); ctls.forEach((c) => { try { c.abort(); } catch (_e) { /* ignore */ } }); } else if (--left <= 0) resolve(''); }).catch(() => { if (--left <= 0) resolve(''); });
        }
      });
    };
    const first = (Deno.env.get('READ_FIRST') || 'gemini').toLowerCase() === 'openrouter' ? [viaOpenRouter, viaGemini] : [viaGemini, viaOpenRouter];
    for (const f of first) { const text = await f(); if (text) return out({ ok: true, text: text.slice(0, 6000), left: await leftNow(), limit: ul }); }
    return out({ ok: false, why: 'busy', dbg: dbg.join(' ') });
  } catch (_e) {
    return out({ ok: false, why: 'busy', dbg: 'crash' });
  }
});
