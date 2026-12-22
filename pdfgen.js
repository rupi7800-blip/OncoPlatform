'use strict';
/* Generatore PDF minimale, senza librerie esterne e senza rete: Helvetica standard (WinAnsi),
   impaginazione A4 con ritorno a capo automatico. Usato per scaricare i risultati delle schede. */
const PDFGEN = (function(){
  const W = 595, H = 842, MX = 50, MT = 56, MB = 56, CW = W - 2*MX;
  // larghezze Helvetica (per 1000) dei caratteri ASCII 32..126
  const HW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
    1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
    333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const MAP = {'\u2018':"'",'\u2019':"'",'\u201C':'"','\u201D':'"','\u2013':'\x96','\u2014':'\x97','\u2026':'\x85','\u2022':'\x95',
    '\u2265':'>=','\u2264':'<=','\u2192':'->','\u2190':'<-','\u2191':'su','\u2193':'giu','\u2212':'-','\u2248':'~','\u2260':'!=',
    '\u03B1':'alfa','\u03B2':'beta','\u03B3':'gamma','\u03B4':'delta','\u03BA':'kappa','\u03BC':'\xB5','\u03B5':'epsilon','\u03C1':'rho','\u03B8':'theta','\u03C3':'sigma','\u03C9':'omega','\u03BB':'lambda','\u0394':'Delta',
    '\u2605':'','\u2606':'','\u00A0':' ','\u200B':'','\u2009':' ','\u202F':' ','\u2011':'-','\u2010':'-','\u2032':"'",'\u2033':'"'};
  function clean(t){
    let s = String(t == null ? '' : t).replace(/[\r\n\t]+/g, ' ');
    let o = '';
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (MAP[ch] !== undefined) o += MAP[ch];
      else if ((c >= 32 && c < 127) || (c >= 160 && c <= 255)) o += ch;
      else o += '?';
    }
    return o;
  }
  function cw(ch, bold){
    const c = ch.charCodeAt(0);
    let w = c >= 32 && c < 127 ? HW[c - 32] : 556;
    if (c >= 192 && c <= 255) { const b = 'AAAAAACEEEEIIIIDNOOOOOxOUUUUYpsaaaaaaceeeeiiiidnooooo/ouuuuypy'[c - 192]; const bc = b.charCodeAt(0); if (bc >= 32 && bc < 127 && b !== 'x' && b !== '/') w = HW[bc - 32]; }
    return (bold ? w * 1.07 : w) / 1000;
  }
  function width(t, size, bold){ let w = 0; for (let i = 0; i < t.length; i++) w += cw(t[i], bold); return w * size; }
  function wrap(t, size, bold, maxW){
    const words = clean(t).split(' ').filter(Boolean), lines = []; let cur = '';
    for (let w of words) {
      while (width(w, size, bold) > maxW) { // parola più larga della riga: spezza
        let k = 1; while (k < w.length && width(w.slice(0, k + 1), size, bold) <= maxW) k++;
        if (cur) { lines.push(cur); cur = ''; }
        lines.push(w.slice(0, k)); w = w.slice(k);
      }
      const trial = cur ? cur + ' ' + w : w;
      if (width(trial, size, bold) <= maxW) cur = trial; else { lines.push(cur); cur = w; }
    }
    if (cur || !lines.length) lines.push(cur);
    return lines;
  }
  function esc(s){
    let o = '';
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i), ch = s[i];
      if (ch === '(' || ch === ')' || ch === '\\') o += '\\' + ch;
      else if (c < 32 || c > 126) o += '\\' + c.toString(8).padStart(3, '0');
      else o += ch;
    }
    return o;
  }
  // blocks: {t, size, bold, indent, before, after, keep, newPage, gray}
  function build(blocks, meta){
    const pages = []; let cur = null, y = 0;
    const newPage = () => { cur = []; pages.push(cur); y = H - MT; };
    newPage();
    for (const b of blocks) {
      const size = b.size || 9.5, lead = size * 1.32, bold = !!b.bold, ind = b.indent || 0;
      if (b.newPage && cur.length) newPage();
      const lines = wrap(b.t, size, bold, CW - ind);
      const need = (b.before || 0) + lead * Math.min(lines.length, b.keep || 2);
      if (y - need < MB) newPage();
      else y -= (b.before || 0);
      for (const ln of lines) {
        if (y - lead < MB) newPage();
        y -= lead;
        cur.push({x: MX + ind, y, t: ln, size, bold, gray: b.gray});
      }
      y -= (b.after || 0);
    }
    const N = pages.length, objs = [];
    const add = s => { objs.push(s); return objs.length; };
    add('<< /Type /Catalog /Pages 2 0 R >>');
    add('PAGES');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const kids = [];
    pages.forEach((p, i) => {
      let c = 'BT\n';
      for (const l of p) c += (l.gray ? '0.35 g' : '0 g') + ` /F${l.bold ? 2 : 1} ${l.size} Tf 1 0 0 1 ${l.x.toFixed(2)} ${l.y.toFixed(2)} Tm (${esc(l.t)}) Tj\n`;
      const foot = clean(`${meta.footer} - pagina ${i + 1} di ${N}`);
      c += `0.35 g /F1 8 Tf 1 0 0 1 ${MX} 30 Tm (${esc(foot)}) Tj\nET\n`;
      const cid = add(`<< /Length ${c.length} >>\nstream\n${c}endstream`);
      kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cid} 0 R >>`));
    });
    objs[1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${N} >>`;
    const info = add(`<< /Title (${esc(clean(meta.title))}) /Producer (OncoPlatform) >>`);
    let out = '%PDF-1.4\n', offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xr = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xr}\n%%EOF`;
    const u = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) u[i] = out.charCodeAt(i) & 255;
    return u;
  }
  function download(bytes, name){
    const url = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return {build, download, clean};
})();
