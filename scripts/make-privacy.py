# Builds public/privacy.html from src/lib/legal.ts so the web page and the in-app text never drift apart.
import re, html, json
s = open('src/lib/legal.ts').read()
def grab(name):
    b = s.split('export const ' + name)[1].split('];')[0]
    return [(h.replace("\\'", "'"), p.replace("\\'", "'")) for h, p in re.findall(r"\{ h: '((?:[^'\\]|\\.)*)', p: '((?:[^'\\]|\\.)*)' \}", b)]
email = re.search(r"SUPPORT_EMAIL = '([^']+)'", s).group(1)
e = html.escape
COL = {
 'What we store': ('#4f8cff', '#2f6bff'), 'Where it lives': ('#22b8d8', '#1a8fc0'), 'What we never do': ('#ff7a6b', '#e5484d'), 'Location': ('#34c8f0', '#1e9be0'),
 'App lock': ('#ffb454', '#f08a24'), 'Your control': ('#34d399', '#12a58a'), 'Contact': ('#8fa8c0', '#5f7a96'),
 'Using My Life': ('#4f8cff', '#2f6bff'), 'Your content': ('#34d399', '#12a58a'), 'Religious content': ('#2fcf9a', '#0f9e72'), 'Assistant': ('#34c8f0', '#1e9be0'),
 'No warranty': ('#ffb454', '#f08a24'), 'Changes': ('#8fa8c0', '#5f7a96'),
}
FALL = [('#4f8cff', '#2f6bff'), ('#34d399', '#12a58a'), ('#ffb454', '#f08a24'), ('#ff7a6b', '#e5484d'), ('#34c8f0', '#1e9be0')]
def col(h, i): return COL.get(h, FALL[(i - 1) % len(FALL)])
def sec(prefix, items, ref=None):
    out = ''
    for i, (h, p) in enumerate(items, 1):
        c1, c2 = col(ref[i - 1][0] if ref else h, i)
        out += f'<article class="card" id="{prefix}-{i}"><span class="num" style="background:linear-gradient(135deg,{c1},{c2})">{i}</span><div><h3>{e(h)}</h3><p>{e(p).replace(chr(92) + 'n', '<br>')}</p></div></article>'
    return out
def toc(prefix, items):
    return ''.join(f'<a href="#{prefix}-{i}">{e(h)}</a>' for i, (h, _) in enumerate(items, 1))
P, T = grab('PRIVACY'), grab('TERMS')
PM, TM = grab('PRIVACY_MS'), grab('TERMS_MS')
assert len(PM) == len(P) and len(TM) == len(T), 'The Bahasa Melayu text must have the same sections as the English one'
# The version and date come from LEGAL_META in legal.ts (the day the text really changed), never from the day this script runs.
M = re.search(r"LEGAL_META = \{ version: (\d+), updated: '([^']+)', updatedMs: '([^']+)', app: '([^']+)' \}", s)
assert M, 'LEGAL_META not found in legal.ts'
ver, upd, updms, appv = M.groups()

v = open('src/lib/legalView.ts').read()
STR = r"'((?:[^'\\]|\\.)*)'"
def unq(x): return x.replace("\\'", "'")
def grab_glance(name):
    b = v.split('export const ' + name)[1].split('];')[0]
    r = re.findall(r"\{ icon: '(\w+)', c: \['(#\w+)', '(#\w+)'\], en: " + STR + ", ms: " + STR + r", to: (\d+) \}", b)
    return [dict(icon=i, c=[a, c], en=unq(en), ms=unq(ms), to=int(t)) for i, a, c, en, ms, t in r]
def grab_cats(name):
    b = v.split('export const ' + name)[1].split('];')[0]
    r = re.findall(r"\{ k: '(\w+)', icon: '(\w+)', c: \['(#\w+)', '(#\w+)'\], en: " + STR + ", ms: " + STR + ", subEn: " + STR + ", subMs: " + STR + r", ids: \[([\d, ]*)\] \}", b)
    return [dict(k=k, icon=i, c=[a, c], en=unq(en), ms=unq(ms), subEn=unq(se), subMs=unq(sm), ids=[int(x) for x in ids.split(',') if x.strip()]) for k, i, a, c, en, ms, se, sm, ids in r]
def doc(en, ms, glance, cats, title, titlems, sub, subms):
    sec = lambda items: [dict(h=h, p=p.replace('\\n', '\n')) for h, p in items]
    return dict(title=title, titleMs=titlems, subEn=sub, subMs=subms, en=sec(en), ms=sec(ms), glance=glance, cats=cats)
DATA = dict(
  privacy=doc(P, PM, grab_glance('PRIVACY_GLANCE'), grab_cats('PRIVACY_CATS'), 'Privacy Policy', 'Dasar Privasi', 'How My Life 1.0 handles your data', 'Bagaimana My Life 1.0 mengendalikan data anda'),
  terms=doc(T, TM, grab_glance('TERMS_GLANCE'), grab_cats('TERMS_CATS'), 'Terms of Use', 'Terma Penggunaan', 'The simple rules for using the app', 'Peraturan ringkas menggunakan app'),
  meta=dict(ver=ver, upd=upd, updMs=updms, app=appv, email=email),
)
for k in ('privacy', 'terms'):
    d = DATA[k]
    assert len(d['glance']) >= 4 and len(d['cats']) >= 2, 'legalView.ts could not be read'
    for g in d['glance']: assert g['to'] < len(d['en'])
    for c in d['cats']:
        for i in c['ids']: assert i < len(d['en'])
ICO = {
 'phone': 'M8.5 3h7A1.5 1.5 0 0 1 17 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5v-15A1.5 1.5 0 0 1 8.5 3zM11 18h2',
 'heart': 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
 'spark': 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z',
 'ban': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.6l12.8 12.8',
 'trash': 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10 11v5.5M14 11v5.5',
 'doc': 'M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5zM13.5 3.5V8H18M9.5 12h5M9.5 15.5h5',
 'folder': 'M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-10z',
 'chat': 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3v-3H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z',
 'family': 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16.5 11a2.5 2.5 0 1 0 0-5M17 14.7c2 .4 3.5 2 3.5 4.8',
 'lock': 'M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
 'tag': 'M3.5 12.2V5.5a1 1 0 0 1 1-1h6.7a1 1 0 0 1 .7.3l8 8a1 1 0 0 1 0 1.4l-6.7 6.7a1 1 0 0 1-1.4 0l-8-8a1 1 0 0 1-.3-.7zM8 8.5h.01',
 'info': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.8h.01',
 'scale': 'M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a3 3 0 0 0 5 0L5 7zM19 7l-2.5 6a3 3 0 0 0 5 0L19 7z',
 'user': 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6',
}
DATA['ico'] = ICO
data_json = json.dumps(DATA, ensure_ascii=False).replace('</', '<\\/')
noscript = ''.join(f'<h3>{e(h)}</h3><p>{e(p).replace(chr(10), "<br>")}</p>' for h, p in P + T)
CSS = r"""
:root{--tx:#fff;--dim:rgba(255,255,255,.72);--line:rgba(255,255,255,.16);--glass:rgba(255,255,255,.08)}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--tx);min-height:100vh;background:#06121c;position:relative;overflow-x:hidden}
body:before{content:"";position:fixed;inset:0;z-index:-2;background:linear-gradient(165deg,#06121c,#0a2230 55%,#0b3140)}
.blob{position:fixed;z-index:-1;border-radius:50%;filter:blur(70px);opacity:.5}.b1{width:380px;height:380px;right:-120px;top:-80px;background:#0e9f8e}.b2{width:340px;height:340px;left:-130px;bottom:-60px;background:#1d6fd8;opacity:.3}
@media(max-width:860px),(pointer:coarse){.blob{filter:none;opacity:.35}}
.wrap{max-width:760px;margin:0 auto;padding:18px 18px 60px}
.top{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.top img{width:40px;height:40px;border-radius:22%;box-shadow:0 0 0 1px var(--line)}.top b{font-size:15px;margin-right:auto}
.pills{display:flex;background:rgba(0,0,0,.28);border:1px solid var(--line);border-radius:999px;padding:4px;gap:4px}
.pills button{flex:1;border:0;background:none;transition:background .3s,opacity .3s,box-shadow .3s;color:#fff;font:600 13.5px inherit;font-family:inherit;padding:10px 14px;border-radius:999px;cursor:pointer;opacity:.85}
.pills button.on{background:linear-gradient(135deg,#2dd4a7,#22b8d8);color:#04201c;opacity:1;box-shadow:0 6px 18px rgba(45,212,167,.35)}
.doc{margin-bottom:12px}
h1{margin:18px 0 2px;font-size:clamp(28px,5vw,38px);letter-spacing:-.8px;line-height:1.15}
.sub{margin:0;color:var(--dim)}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}
.chip{padding:6px 13px;border-radius:999px;font-size:12.5px;font-weight:700;border:1px solid var(--line);color:#fff}
.chip.t{border-color:rgba(111,227,210,.55);background:rgba(111,227,210,.1);color:#9ff0e2}.chip.g{border-color:rgba(241,215,154,.55);background:rgba(241,215,154,.1);color:#f6dfa4}
.search{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;margin-top:16px;padding:0 16px;height:50px;border-radius:999px;background:var(--glass);border:1px solid var(--line);transition:box-shadow .3s,border-color .3s,background .3s}.search:focus-within{border-color:rgba(125,240,198,.8);background:rgba(125,240,198,.1);box-shadow:0 0 0 4px rgba(125,240,198,.18),0 0 26px rgba(125,240,198,.3)}.search:focus-within svg{stroke:#7df0c6}.search:after{content:"";position:absolute;top:0;bottom:0;left:-45%;width:35%;background:linear-gradient(100deg,transparent,rgba(125,240,198,.35),transparent);opacity:0;pointer-events:none}.search:focus-within:after{animation:shn .9s ease-out}@keyframes shn{0%{left:-45%;opacity:1}100%{left:120%;opacity:1}}
.search svg{flex:0 0 20px}.search input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:16px inherit;font-family:inherit}.search input::placeholder{color:rgba(255,255,255,.55)}
.panel{border:1px solid rgba(143,163,255,.4);background:var(--glass);border-radius:24px;padding:18px 18px 6px;margin-top:18px}
.lab{font-size:13px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#6fe3d2;margin:0 0 6px}
.glance{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);color:#fff;font:inherit;padding:14px 2px;cursor:pointer}
.glance:first-of-type{border-top:0}
.bd{flex:0 0 46px;height:46px;border-radius:15px;display:grid;place-items:center}.bd svg{width:23px;height:23px;fill:none;stroke:#fff;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.glance span.t{flex:1;font-size:17px;line-height:1.35}.chev{flex:0 0 16px;opacity:.6}
.cat{border:1px solid var(--line);background:var(--glass);border-radius:24px;margin-top:12px;overflow:hidden}
.cat>button{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:none;border:0;color:#fff;font:inherit;padding:16px;cursor:pointer}
.cat .tx{flex:1;min-width:0}.cat .tx b{display:block;font-size:19px;line-height:1.25}.cat .tx small{color:var(--dim);font-size:14px}
.cat .n{font-size:18px;opacity:.75;margin-right:4px}
.cat .body{display:none;padding:0 16px 10px}.cat.open .body{display:block}.cat.open .chev{transform:rotate(90deg)}
.sec{border-top:1px solid var(--line)}.sec>button{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:none;border:0;color:#fff;font:600 16px inherit;font-family:inherit;padding:13px 2px;cursor:pointer}
.sec>button span{flex:1}.sec p{display:none;margin:0 0 14px;color:rgba(255,255,255,.86);font-size:15.5px;line-height:1.65;white-space:pre-line}
.sec.open p{display:block}.sec.open .chev{transform:rotate(90deg)}.sec.hl{background:rgba(255,235,150,.09);border-radius:12px}
.full{display:block;width:100%;margin-top:18px;padding:15px;border-radius:999px;border:1px solid var(--line);background:var(--glass);color:#fff;font:700 15px inherit;font-family:inherit;cursor:pointer}
.card{display:flex;gap:14px;border:1px solid var(--line);background:var(--glass);border-radius:22px;padding:18px;margin-top:12px;scroll-margin-top:12px}
.card .num{flex:0 0 34px;height:34px;border-radius:12px;display:grid;place-items:center;font-weight:800;background:linear-gradient(135deg,#5b8cff,#3b6bff)}
.card h3{margin:2px 0 4px;font-size:17px}.card p{margin:0;color:rgba(255,255,255,.86);font-size:15.5px;white-space:pre-line}
.res{margin-top:6px}.none{margin:18px 4px;color:var(--dim)}
.contact{margin-top:40px;text-align:center;padding:28px 20px;border-radius:26px;background:linear-gradient(135deg,rgba(111,227,210,.2),rgba(143,163,255,.18));border:1px solid var(--line)}
.contact h2{margin:0 0 6px;font-size:22px}.contact p{margin:0 0 16px;color:rgba(255,255,255,.85)}
.btn{display:inline-block;padding:12px 24px;border-radius:999px;background:linear-gradient(135deg,#6fe3d2,#8fa3ff);color:#06231f;font-weight:800;text-decoration:none}
footer{text-align:center;color:rgba(255,255,255,.55);font-size:12.5px;margin-top:30px}
.hide{display:none!important}
.rv{opacity:0;transform:translateY(26px)}
.rv.in{opacity:1;transform:none;transition:opacity .7s cubic-bezier(.2,.7,.2,1),transform .7s cubic-bezier(.2,.7,.2,1);transition-delay:var(--d,0s)}
@media(prefers-reduced-motion:no-preference){
.b1{animation:dr1 16s ease-in-out infinite alternate}.b2{animation:dr2 19s ease-in-out infinite alternate}
@keyframes dr1{to{transform:translate(-60px,70px) scale(1.15)}}@keyframes dr2{to{transform:translate(70px,-60px) scale(1.12)}}
.top img{animation:lg .9s cubic-bezier(.2,.8,.2,1) both,fl 6s ease-in-out .9s infinite}
@keyframes lg{from{opacity:0;transform:scale(.6) translateY(14px)}}@keyframes fl{50%{transform:translateY(-5px)}}
h1{animation:up .8s .15s cubic-bezier(.2,.7,.2,1) both;background:linear-gradient(90deg,#fff,#b8f5e6);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{animation:up .8s .3s cubic-bezier(.2,.7,.2,1) both}.chips{animation:up .8s .45s cubic-bezier(.2,.7,.2,1) both}
@keyframes up{from{opacity:0;transform:translateY(22px)}}
.cat,.card,.panel{transition:transform .35s,border-color .35s,background .35s}.cat:hover,.card:hover{transform:translateY(-3px);border-color:rgba(45,212,167,.4)}
.card .num{animation:pop .6s .15s cubic-bezier(.3,1.6,.5,1) both}@keyframes pop{from{transform:scale(0) rotate(-40deg)}}
.bd{animation:bp 3.6s ease-in-out infinite}@keyframes bp{50%{transform:scale(1.08) rotate(-4deg)}}
.btn{position:relative;overflow:hidden}.btn:after{content:"";position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:sh 3.8s ease-in-out infinite}@keyframes sh{0%,55%{left:-60%}100%{left:130%}}
.contact{animation:cg 5s ease-in-out infinite alternate}@keyframes cg{to{box-shadow:0 0 50px rgba(45,212,167,.25)}}
.glance:active,.cat>button:active,.sec>button:active,.full:active,.pills button:active,.btn:active{transform:scale(.97)}}
@media(prefers-reduced-motion:reduce){.rv{opacity:1;transform:none}}
"""
JS = r"""
var D=JSON.parse(document.getElementById('d').textContent),K='privacy',L=0,S='',full=false,openCat='',openSec={};
var $=function(i){return document.getElementById(i)};
function ico(k){return '<svg viewBox="0 0 24 24"><path d="'+D.ico[k]+'"/></svg>'}
function bd(c,k){return '<span class="bd" style="background:linear-gradient(135deg,'+c[0]+','+c[1]+')">'+ico(k)+'</span>'}
var CH='<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
function T(a,b){return L?b:a}
function esc(x){return x.replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
function render(){
 var d=D[K],secs=L?d.ms:d.en,q=S.trim().toLowerCase(),h='';
 document.title='My Life 1.0 · '+T(d.title,d.titleMs);
 $('docs').innerHTML='<button class="'+(K=='privacy'?'on':'')+'" data-k="privacy">'+T('Privacy','Privasi')+'</button><button class="'+(K=='terms'?'on':'')+'" data-k="terms">'+T('Terms','Terma')+'</button>';
 $('langs').innerHTML='<button class="'+(L?'':'on')+'" data-l="0">English</button><button class="'+(L?'on':'')+'" data-l="1">Bahasa Melayu</button>';
 $('ttl').textContent=T(d.title,d.titleMs);$('sub').textContent=T(d.subEn,d.subMs);
 $('chips').innerHTML='<span class="chip t">'+T('Policy version ','Versi dasar ')+D.meta.ver+'</span><span class="chip g">'+T('Updated ','Dikemas kini ')+(L?D.meta.updMs:D.meta.upd)+'</span><span class="chip">'+T('Applies to My Life ','Terpakai untuk My Life ')+D.meta.app+'</span>';
 $('q').placeholder=T('Search the policy','Cari dalam dasar');
 if(q){
  var hits=[];secs.forEach(function(s,i){if(s.h.toLowerCase().indexOf(q)>=0||s.p.toLowerCase().indexOf(q)>=0)hits.push(i)});
  h=hits.length?'<div class="res">'+hits.map(function(i){return card(secs,i)}).join('')+'</div>':'<p class="none">'+T('Nothing found. Try another word.','Tiada hasil. Cuba perkataan lain.')+'</p>';
 }else if(full){
  h='<div>'+secs.map(function(s,i){return card(secs,i)}).join('')+'</div><button class="full" id="fb">'+T('Back to topics','Kembali ke topik')+'</button>';
 }else{
  h='<div class="panel"><p class="lab">'+T('At a glance','Sekilas pandang')+'</p>'+d.glance.map(function(g,i){return '<button class="glance" data-g="'+i+'">'+bd(g.c,g.icon)+'<span class="t">'+esc(L?g.ms:g.en)+'</span>'+CH+'</button>'}).join('')+'</div>';
  h+='<p class="lab" style="margin:26px 4px 0">'+T('Browse by topic','Layari ikut topik')+'</p>';
  var used={};d.cats.forEach(function(c){c.ids.forEach(function(i){used[i]=1})});
  var cats=d.cats.slice(),rest=[];secs.forEach(function(s,i){if(!used[i])rest.push(i)});
  if(rest.length)cats.push({k:'more',icon:'info',c:['#8fa8c0','#5f7a96'],en:'More',ms:'Lain-lain',subEn:'Everything else',subMs:'Selebihnya',ids:rest});
  h+=cats.map(function(c){var o=openCat==c.k;return '<div class="cat'+(o?' open':'')+'"><button data-c="'+c.k+'">'+bd(c.c,c.icon)+'<span class="tx"><b>'+esc(L?c.ms:c.en)+'</b><small>'+esc(L?c.subMs:c.subEn)+'</small></span><span class="n">'+c.ids.length+'</span>'+CH+'</button><div class="body">'+c.ids.map(function(i){var so=openSec[i];return '<div class="sec'+(so?' open':'')+'" id="s'+i+'"><button data-s="'+i+'"><span>'+esc(secs[i].h)+'</span>'+CH+'</button><p>'+esc(secs[i].p)+'</p></div>'}).join('')+'</div></div>'}).join('');
  h+='<button class="full" id="fb">'+T('Read the full document','Baca dokumen penuh')+'</button>';
 }
 $('out').innerHTML=h;
 reveal(q?'s':'')
}
var lastView='',io=null;
function reveal(){
 var vk=K+'|'+L+'|'+full+'|'+(S.trim()?1:0);if(vk===lastView)return;lastView=vk;
 var els=document.querySelectorAll('#out .panel,#out .lab,#out .cat,#out .card,#out .full,#out .none');
 if(!('IntersectionObserver' in window)){return}
 if(io)io.disconnect();
 io=new IntersectionObserver(function(a){a.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.08});
 els.forEach(function(e,i){e.classList.add('rv');e.style.setProperty('--d',(i%3)*.07+'s');io.observe(e)});
}
function card(secs,i){return '<article class="card" id="f'+i+'"><span class="num">'+(i+1)+'</span><div><h3>'+esc(secs[i].h)+'</h3><p>'+esc(secs[i].p)+'</p></div></article>'}
function go(k,l){if(k)K=k;if(l!==undefined)L=l;S='';$('q').value='';full=false;openCat='';openSec={};render();window.scrollTo(0,0)}
document.addEventListener('click',function(ev){
 var b=ev.target.closest('button');if(!b)return;var d=D[K];
 if(b.dataset.k)return go(b.dataset.k);
 if(b.dataset.l!==undefined)return go(null,+b.dataset.l);
 if(b.id=='fb'){full=!full;render();return window.scrollTo(0,0)}
 if(b.dataset.c){openCat=openCat==b.dataset.c?'':b.dataset.c;return render()}
 if(b.dataset.s){var i=+b.dataset.s;openSec[i]=!openSec[i];return render()}
 if(b.dataset.g!==undefined){var t=d.glance[+b.dataset.g].to,c=null;d.cats.forEach(function(x){if(x.ids.indexOf(t)>=0)c=x});
  openCat=c?c.k:'more';openSec={};openSec[t]=true;render();var el=$('s'+t);if(el){el.classList.add('hl');el.scrollIntoView({behavior:'smooth',block:'center'})}}
});
$('q').addEventListener('input',function(){S=this.value;render()});
var hs=location.hash.replace('#','');if(hs=='terms'||hs=='terma')K='terms';if(hs=='privasi'||hs=='terma')L=1;
render();
"""
art = '<div class="blob b1"></div><div class="blob b2"></div>'
page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>My Life 1.0 · Privacy Policy and Terms</title><link rel="icon" href="icon.png"><meta name="description" content="How My Life 1.0 handles your data. Everything stays on your phone."><link rel="apple-touch-icon" href="icon.png"><link rel="canonical" href="https://mylife1app.com/privacy.html"><meta name="author" content="Adli Syahmi"><meta name="robots" content="index,follow"><meta property="og:type" content="website"><meta property="og:site_name" content="My Life 1.0"><meta property="og:title" content="My Life 1.0 · Privacy Policy and Terms"><meta property="og:description" content="How My Life 1.0 handles your data. Everything stays on your phone."><meta property="og:url" content="https://mylife1app.com/privacy.html"><meta property="og:image" content="https://mylife1app.com/welcome/og.jpg"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="My Life 1.0 · Privacy Policy and Terms"><meta name="twitter:description" content="How My Life 1.0 handles your data. Everything stays on your phone.">
<style>{CSS}</style></head><body>{art}
<div class="wrap"><div class="top"><img src="icon.png" alt="My Life 1.0" width="40" height="40"><b>My Life 1.0</b></div>
<div class="pills" id="docs"></div><h1 id="ttl">Privacy Policy</h1><p class="sub" id="sub"></p>
<div class="pills" id="langs" style="margin-top:16px"></div><div class="chips" id="chips"></div>
<label class="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input id="q" type="search" placeholder="Search the policy" autocomplete="off"></label>
<div id="out"><noscript>{noscript}</noscript></div>
<section class="contact" id="contact"><h2>Questions?</h2><p>Write to the developer about privacy, a problem or an idea.</p><a class="btn" href="mailto:{email}">{email}</a></section>
<footer>© 2026 My Life 1.0. All rights reserved.</footer></div>
<script id="d" type="application/json">{data_json}</script><script>{JS}</script></body></html>"""
open('public/privacy.html', 'w').write(page)
print(len(page))
