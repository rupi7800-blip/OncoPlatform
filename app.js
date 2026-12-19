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
  const sel = $('#sel');
  sel.innerHTML = d.mechanisms.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
  const go = () => { try { render(d.mechanisms.find(m=>m.id===sel.value)); } catch(e){ $('#main').innerHTML='<div class="note">Errore nella visualizzazione della scheda ('+esc(e.message||e)+').</div>'; } };
  sel.addEventListener('change', go); go();
}).catch(e=>{ $('#main').innerHTML='<div class="note">Impossibile caricare o leggere data/mechanisms.json ('+esc(e.message||e)+'). Se il sito è aperto da file locale, servirlo via HTTP.</div>'; });
