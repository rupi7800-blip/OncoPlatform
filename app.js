'use strict';
const SECTIONS = [
  ['normale','1. Stato normale e alterazione'],
  ['catena','2. Catena causale'],
  ['ridondanze','3. Ridondanza e vie parallele'],
  ['tentativi','4. Storia dei tentativi'],
  ['finestra','5. Finestra terapeutica'],
  ['buchi','6. Buchi residui'],
  ['parametri','Parametri del modello']
];
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Preferiti: salvati solo nel browser (localStorage), nessun dato inviato al server.
const FKEY = 'onco.preferiti.v1';
let favMem = {}, favPersist = true, cur = null;
function loadFav(){
  try { const r = localStorage.getItem(FKEY); const o = r ? JSON.parse(r) : {}; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  catch(e){ favPersist = false; return favMem; }
}
function saveFav(o){
  try { localStorage.setItem(FKEY, JSON.stringify(o)); favMem = o; }
  catch(e){ favPersist = false; favMem = o; }
}
const favKey = (f) => f.tipo + ':' + f.id;
function star(f){
  const on = !!loadFav()[favKey(f)];
  const lab = (on ? 'Rimuovi dai preferiti ' : 'Salva tra i preferiti ') + f.tipo + ' ' + f.id;
  return `<button type="button" class="fav" data-tipo="${esc(f.tipo)}" data-id="${esc(f.id)}" data-ver="${f.verificata===true?1:0}" aria-pressed="${on}" aria-label="${esc(lab)}" title="${esc(lab)}">${on?'★':'☆'}</button>`;
}
function src(f){
  if(!f || !f.id) return '<span class="b ko">fonte non reperita · non verificata</span>';
  const ok = f.verificata === true;
  return `<span class="b ${ok?'ok':'ko'}">${esc(f.tipo)} ${esc(f.id)} · ${ok?'verificata':'non verificata'}</span>${star(f)}`;
}
const LIV = {in_vitro:'in vitro', ex_vivo:'ex vivo', animale:'modello animale', clinico:'clinico', ipotesi:'ipotesi dell\'autore'};
function altre(o){
  return o && o.altre_fonti && o.altre_fonti.length ? `<div class="meta">Altre fonti citate nel testo: ${o.altre_fonti.map(src).join(' ')}</div>` : '';
}
function claim(c){
  return `<div class="card"><div>${esc(c.testo)}</div>
  <div class="meta">${c.livello?esc(LIV[c.livello]||c.livello)+' · ':''}${c.prova?'prova: '+esc(c.prova)+' · ':''}${src(c.fonte)}${c.inferenza?' · <b>inferenza, non misura diretta</b>':''}</div>${altre(c)}</div>`;
}
function list(arr, empty){
  return arr && arr.length ? arr.map(claim).join('') : `<p class="meta">${empty}</p>`;
}
function tentativi(arr){
  if(!arr.length) return '<p class="meta">Nessun tentativo registrato. Cercare anche trial sospesi, terminati o mai pubblicati; se la ragione non è pubblica, scriverlo.</p>';
  const rows = arr.map(t=>`<tr><td>${esc(t.composto)}</td><td>${esc(t.bersaglio)}</td><td>${esc(t.fase)}</td><td>${esc(t.esito)}</td><td>${esc(t.ragione||'non reperita')}</td><td>${src(t.fonte)}${altre(t)}</td></tr>`).join('');
  return `<div class="tw"><table><thead><tr><th>Composto</th><th>Bersaglio</th><th>Fase</th><th>Esito</th><th>Ragione interruzione</th><th>Fonte</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function buchi(arr){
  if(!arr.length) return '<p class="meta">Compilare solo dopo i punti 1-5.</p>';
  return arr.map(b=>`<div class="card"><b>${esc(b.domanda)}</b>${b.verifica?`<div class="meta">Verifica nella letteratura: ${esc(b.verifica)}</div>`:''}${altre(b)}<div class="meta">Disegno proposto: ${esc(b.disegno)}<br>Falsificata se: ${esc(b.falsificazione)}</div></div>`).join('');
}
function parametri(arr){
  if(!arr.length) return '<p class="meta">Nessuna simulazione prodotta. Qui si elencano i parametri necessari: misurato (con fonte), stimato per analogia, oppure assente.</p>';
  const rows = arr.map(p=>`<tr><td>${esc(p.nome)}</td><td>${esc(p.stato)}</td><td>${esc(p.valore??'')}</td><td>${src(p.fonte)}</td></tr>`).join('');
  return `<div class="tw"><table><thead><tr><th>Parametro</th><th>Stato</th><th>Valore</th><th>Fonte</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function ctxOf(b){
  let t = '';
  const card = b.closest('.card');
  if(card && card.firstElementChild) t = card.firstElementChild.textContent;
  else { const tr = b.closest('tr'); if(tr) t = [...tr.cells].slice(0,2).map(c=>c.textContent).join(' — '); }
  t = t.replace(/\s+/g,' ').trim();
  return t.length > 220 ? t.slice(0,217) + '…' : t;
}
function syncFav(){
  const o = loadFav();
  document.querySelectorAll('.fav').forEach(b=>{
    const on = !!o[b.dataset.tipo + ':' + b.dataset.id];
    b.setAttribute('aria-pressed', on); b.textContent = on ? '★' : '☆';
    const lab = (on ? 'Rimuovi dai preferiti ' : 'Salva tra i preferiti ') + b.dataset.tipo + ' ' + b.dataset.id;
    b.setAttribute('aria-label', lab); b.title = lab;
  });
  $('#favn').textContent = Object.keys(o).length;
}
function linkOf(tipo, id){
  if(!/^[A-Za-z0-9]+$/.test(id||'')) return '';
  const u = tipo === 'PMID' ? 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/' : tipo === 'NCT' ? 'https://clinicaltrials.gov/study/' + id : '';
  return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">apri la fonte</a>` : '';
}
function renderFav(){
  const o = loadFav(), arr = Object.entries(o).sort((a,b)=>((b[1]&&b[1].t)||0)-((a[1]&&a[1].t)||0));
  const warn = favPersist ? '' : '<div class="note">Questo browser non permette di salvare i dati del sito: i preferiti restano solo finché la pagina è aperta.</div>';
  const body = arr.length ? arr.map(([k,v])=>{
    v = v || {};
    return `<div class="card"><div><b>${esc(v.tipo||'')} ${esc(v.id||'')}</b> · ${v.verificata?'<span class="b ok">verificata</span>':'<span class="b ko">non verificata</span>'}</div>
    ${v.ctx?`<div>${esc(v.ctx)}</div>`:''}
    <div class="meta">${v.mechName?'Scheda: '+esc(v.mechName)+' · ':''}${linkOf(v.tipo, v.id)}</div>
    <div class="acts">${v.mech?`<button type="button" class="gofav" data-mech="${esc(v.mech)}">Apri la scheda</button>`:''}<button type="button" class="rmfav" data-key="${esc(k)}">Rimuovi</button></div></div>`;
  }).join('') : '<p class="meta">Nessun preferito. Tocca la stella ☆ accanto a un identificativo (PMID o NCT) per salvarlo.</p>';
  $('#favpanel').innerHTML = `<h2>Preferiti</h2><p class="meta">Salvati solo in questo browser: non vengono inviati a nessun server e non si trasferiscono su altri dispositivi.</p>${warn}${body}`;
}
document.addEventListener('click', e=>{
  const b = e.target.closest('.fav');
  if(b){
    const key = b.dataset.tipo + ':' + b.dataset.id, o = {...loadFav()};
    if(o[key]) delete o[key];
    else o[key] = {tipo:b.dataset.tipo, id:b.dataset.id, verificata:b.dataset.ver==='1', mech:cur&&cur.id, mechName:cur&&cur.name, ctx:ctxOf(b), t:Date.now()};
    saveFav(o); syncFav(); if(!$('#favpanel').hidden) renderFav();
    return;
  }
  const rm = e.target.closest('.rmfav');
  if(rm){ const o = {...loadFav()}; delete o[rm.dataset.key]; saveFav(o); syncFav(); renderFav(); return; }
  const go = e.target.closest('.gofav');
  if(go){ const s = $('#sel'); s.value = go.dataset.mech; s.dispatchEvent(new Event('change')); $('#favpanel').hidden = true; $('#favbtn').setAttribute('aria-expanded','false'); window.scrollTo(0,0); return; }
  if(e.target.closest('#favbtn')){
    const p = $('#favpanel'); p.hidden = !p.hidden;
    $('#favbtn').setAttribute('aria-expanded', String(!p.hidden));
    if(!p.hidden){ renderFav(); p.scrollIntoView({block:'start'}); }
  }
});

// Esportazione PDF: i risultati delle schede (una o tutte) in un file scaricabile, generato nel browser.
let ALL = [];
const srcT = (f) => (!f || !f.id) ? 'fonte non reperita (non verificata)' : f.tipo + ' ' + f.id + ' (' + (f.verificata === true ? 'verificata' : 'non verificata') + ')';
const altreT = (o) => o && o.altre_fonti && o.altre_fonti.length ? ' Altre fonti: ' + o.altre_fonti.map(srcT).join('; ') + '.' : '';
function claimBlocks(arr, empty){
  if(!arr || !arr.length) return [{t:empty, gray:true, indent:8}];
  const out = [];
  arr.forEach(c=>{
    out.push({t:'\u2022 ' + c.testo, indent:8, before:4, keep:3});
    out.push({t:[c.livello?(LIV[c.livello]||c.livello):'', c.prova?'prova: '+c.prova:'', srcT(c.fonte), c.inferenza?'inferenza, non misura diretta':''].filter(Boolean).join(' - ') + '.' + altreT(c), size:8, gray:true, indent:18});
  });
  return out;
}
function mechBlocks(m, first){
  const r = m.ridondanze || {studiate:false, voci:[]};
  const b = [{t:m.name, size:15, bold:true, newPage:!first, after:4, keep:3}];
  if(m.note) b.push({t:m.note, size:9, before:4});
  if(m.report) b.push({t:'Rapporto di sintesi in PDF: ' + m.report + ' (scaricabile dalla scheda).', size:8, gray:true, before:4});
  const sec = (t)=>b.push({t, size:11.5, bold:true, before:12, after:2, keep:4});
  sec(SECTIONS[0][1]); b.push(...claimBlocks(m.normale,'Nessuna voce.'));
  sec(SECTIONS[1][1]); b.push(...claimBlocks(m.catena,'Nessuna voce.'));
  sec(SECTIONS[2][1]);
  if(!r.studiate) b.push({t:'Nessuno studio di ridondanza reperito: \u00e8 un buco nella conoscenza, non un\'assenza di ridondanza.', size:9, bold:true, indent:8});
  b.push(...claimBlocks(r.voci,'Nessuna via parallela registrata.'));
  sec(SECTIONS[3][1]);
  if(!(m.tentativi||[]).length) b.push({t:'Nessun tentativo registrato.', gray:true, indent:8});
  (m.tentativi||[]).forEach(t=>{
    b.push({t:'\u2022 ' + t.composto + ' - bersaglio: ' + t.bersaglio, bold:true, indent:8, before:4, keep:3});
    b.push({t:'Fase: ' + (t.fase||'n.d.') + '. Esito: ' + (t.esito||'n.d.') + '. Ragione dell\'interruzione: ' + (t.ragione||'non reperita') + '. Fonte: ' + srcT(t.fonte) + '.' + altreT(t), size:8.5, indent:18});
  });
  sec(SECTIONS[4][1]); b.push(...claimBlocks(m.finestra,'Nessuna voce.'));
  sec(SECTIONS[5][1]);
  if(!(m.buchi||[]).length) b.push({t:'Nessuna domanda residua registrata.', gray:true, indent:8});
  (m.buchi||[]).forEach(q=>{
    b.push({t:'\u2022 ' + q.domanda, bold:true, indent:8, before:4, keep:3});
    if(q.verifica) b.push({t:'Verifica nella letteratura: ' + q.verifica + altreT(q), size:8.5, indent:18});
    b.push({t:'Disegno proposto: ' + q.disegno + ' Falsificata se: ' + q.falsificazione, size:8.5, indent:18});
  });
  sec(SECTIONS[6][1]);
  if(!(m.parametri||[]).length) b.push({t:'Nessun parametro registrato.', gray:true, indent:8});
  (m.parametri||[]).forEach(p=>b.push({t:'\u2022 ' + p.nome + ' [' + p.stato + ']' + (p.valore!=null&&p.valore!==''?': ' + p.valore:'') + ' - ' + srcT(p.fonte), indent:8, before:3, size:9}));
  return b;
}
function pdfIntro(titolo, sub){
  return [{t:'OncoPlatform', size:20, bold:true, after:2},
    {t:titolo, size:13, bold:true, after:4, keep:3},
    {t:sub + ' Generato il ' + new Date().toLocaleDateString('it-IT') + '.', size:9, gray:true, after:6},
    {t:'Solo per ricerca e discussione scientifica: nessuna indicazione terapeutica per singoli pazienti. Legenda: "verificata" = identificativo riletto su PubMed o registro dei trial; "non verificata" = non riletto o fonte non reperita. Gli identificativi non vengono mai inventati. I livelli di prova (in vitro, ex vivo, modello animale, clinico, ipotesi) non sono sommabili.', size:8.5, after:8}];
}
function downloadPdf(which){
  try {
    const list = which === 'all' ? ALL : (cur ? [cur] : []);
    if(!list.length) return;
    const day = new Date().toISOString().slice(0,10);
    let blocks = which === 'all'
      ? pdfIntro('Risultati di tutte le ricerche (' + list.length + ' schede)', 'Raccolta completa delle schede a sei passi.').concat([{t:'Indice', size:11.5, bold:true, before:8, after:2}], list.map((m,i)=>({t:(i+1)+'. '+m.name, indent:8, size:9})))
      : pdfIntro('Scheda: ' + cur.name, 'Risultati della ricerca selezionata.');
    list.forEach((m,i)=>{ blocks = blocks.concat(mechBlocks(m, which !== 'all' && i === 0)); });
    if(which !== 'all') blocks.splice(4, 1); // il titolo compare già nell'intestazione
    const bytes = PDFGEN.build(blocks, {title:'OncoPlatform - ' + (which === 'all' ? 'tutte le ricerche' : cur.name), footer:'OncoPlatform - solo ricerca, nessuna indicazione terapeutica'});
    PDFGEN.download(bytes, which === 'all' ? 'oncoplatform_tutte_le_ricerche_' + day + '.pdf' : 'oncoplatform_' + cur.id + '_' + day + '.pdf');
  } catch(e){ alert('Impossibile creare il PDF: ' + (e.message||e)); }
}
document.addEventListener('click', e=>{
  const p = e.target.closest('[data-pdf]');
  if(p) downloadPdf(p.dataset.pdf);
});
function render(m){
  cur = m;
  if(!m){ $('#main').innerHTML='<div class="note">Nessun meccanismo disponibile.</div>'; return; }
  const r = m.ridondanze || {studiate:false, voci:[]};
  const html = {
    normale: list(m.normale,'Funzione fisiologica, alterazione nel tumore, tipi tumorali con e senza alterazione documentata.'),
    catena: list(m.catena,'Passaggi dal segnale a monte al fenotipo, con tipo di prova (biochimica, genetica, correlativa).'),
    ridondanze: (r.studiate?'':'<div class="note">Nessuno studio di ridondanza reperito: è un buco nella conoscenza, non un\'assenza di ridondanza.</div>') + list(r.voci,'Nessuna via parallela registrata.'),
    tentativi: tentativi(m.tentativi||[]),
    finestra: list(m.finestra,'Tessuti sani in cui il nodo è attivo, dipendenza funzionale, tossicità osservate o prevedibili.'),
    buchi: buchi(m.buchi||[]),
    parametri: parametri(m.parametri||[])
  };
  $('#nav').innerHTML = SECTIONS.map(([k,t])=>`<a href="#${k}">${esc(t.split('. ').pop())}</a>`).join('');
  $('#main').innerHTML = (m.note?`<div class="note">${esc(m.note)}</div>`:'') +
    (m.report?`<div class="note"><strong>Rapporto di sintesi (PDF, simil-metanalisi):</strong> <a href="${esc(m.report)}" download>Scarica il PDF</a> · <a href="${esc(m.report)}" target="_blank" rel="noopener">Apri</a><br><span class="meta">Metodi, risultati, valutazione oggettiva, limiti e vantaggi. Non contiene raccomandazioni terapeutiche.</span></div>`:'') +
    SECTIONS.map(([k,t])=>`<section id="${k}"><h2>${esc(t)}</h2>${html[k]}</section>`).join('');
  syncFav();
}
fetch('data/mechanisms.json').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(d=>{
  ALL = d.mechanisms;
  const sel = $('#sel');
  sel.innerHTML = d.mechanisms.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
  const go = () => { try { render(d.mechanisms.find(m=>m.id===sel.value)); } catch(e){ $('#main').innerHTML='<div class="note">Errore nella visualizzazione della scheda ('+esc(e.message||e)+').</div>'; } };
  sel.addEventListener('change', go); go();
}).catch(e=>{ $('#main').innerHTML='<div class="note">Impossibile caricare o leggere data/mechanisms.json ('+esc(e.message||e)+'). Se il sito è aperto da file locale, servirlo via HTTP.</div>'; });
