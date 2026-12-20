#!/usr/bin/env python3
"""Genera il rapporto PDF simil-metanalisi di una scheda: python3 tools/report.py <id>
Legge data/mechanisms.json e reports/src/<id>.json; scrive reports/<id>.pdf."""
import json, math, sys, os
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.graphics.shapes import Drawing, Line, String, Rect, Polygon

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
mid = sys.argv[1]
D = json.load(open(f'{R}/data/mechanisms.json'))
M = next(x for x in D['mechanisms'] if x['id'] == mid)
S = json.load(open(f'{R}/reports/src/{mid}.json'))
F = '/usr/share/fonts/truetype/dejavu/'
pdfmetrics.registerFont(TTFont('Body', F+'DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('Bold', F+'DejaVuSans-Bold.ttf'))
pdfmetrics.registerFontFamily('Body', normal='Body', bold='Bold', italic='Body', boldItalic='Bold')
st = lambda n, **k: ParagraphStyle(n, fontName=k.pop('fontName', 'Body'), **k)
H1 = st('h1', fontName='Bold', fontSize=13, leading=16, spaceBefore=14, spaceAfter=6, textColor=colors.HexColor('#12355b'))
H2 = st('h2', fontName='Bold', fontSize=10.5, leading=13, spaceBefore=8, spaceAfter=3)
B = st('b', fontSize=9, leading=12.5, spaceAfter=5)
SM = st('sm', fontSize=7.5, leading=9.5)
SMB = st('smb', fontName='Bold', fontSize=7.5, leading=9.5)
T0 = st('t0', fontName='Bold', fontSize=19, leading=23, textColor=colors.HexColor('#12355b'), spaceAfter=6)
esc = lambda t: (t or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
P = lambda t, s=B: Paragraph(esc(t), s)

def tab(rows, widths, head=True):
    t = Table(rows, colWidths=widths, repeatRows=1 if head else 0)
    ts = [('GRID', (0,0), (-1,-1), .4, colors.HexColor('#b8c2cc')), ('VALIGN', (0,0), (-1,-1), 'TOP'),
          ('LEFTPADDING', (0,0), (-1,-1), 3), ('RIGHTPADDING', (0,0), (-1,-1), 3)]
    if head: ts.append(('BACKGROUND', (0,0), (-1,0), colors.HexColor('#e6edf5')))
    t.setStyle(TableStyle(ts)); return t

def forest(rows, sx='Favorisce il primo braccio', dx='Favorisce il secondo braccio'):
    w, h, ox, oy = 15.5*cm, 1.0*cm*(len(rows)+2)+.6*cm, 6.2*cm, 1.2*cm
    d = Drawing(w, h)
    lo, hi = .55, 1.3
    x = lambda v: ox + (math.log(v)-math.log(lo))/(math.log(hi)-math.log(lo))*(w-ox-3.2*cm)
    d.add(Line(x(1), oy, x(1), h-.2*cm, strokeColor=colors.grey))
    for k, (name, hr, l, u, pooled) in enumerate(rows):
        y = h-(k+1)*1.0*cm
        d.add(String(0, y-2, name, fontName='Body', fontSize=7.5))
        d.add(Line(x(l), y, x(u), y, strokeColor=colors.black, strokeWidth=1.2))
        if pooled:
            d.add(Polygon([x(l), y, x(hr), y+4, x(u), y, x(hr), y-4], fillColor=colors.HexColor('#12355b')))
        else:
            d.add(Rect(x(hr)-2.5, y-2.5, 5, 5, fillColor=colors.black))
        d.add(String(w-3.0*cm, y-2, f'{hr:.2f} ({l:.2f}-{u:.2f})'.replace('.', ','), fontName='Body', fontSize=7.5))
    for v in (.6, .8, 1.0, 1.2):
        d.add(String(x(v)-5, oy-10, str(v).replace('.', ','), fontName='Body', fontSize=7))
    d.add(String(x(.55), oy-21, sx, fontName='Body', fontSize=7))
    d.add(String(x(1.02), oy-21, dx, fontName='Body', fontSize=7))
    return d

def pool(rows):
    wsum = s = 0
    for _, hr, l, u, _p in rows:
        se = (math.log(u)-math.log(l))/3.92; wi = 1/se**2; wsum += wi; s += wi*math.log(hr)
    m, se = s/wsum, 1/math.sqrt(wsum)
    return math.exp(m), math.exp(m-1.96*se), math.exp(m+1.96*se)

def src(f):
    if not f: return None
    u = f"https://pubmed.ncbi.nlm.nih.gov/{f['id']}/" if f['tipo'] == 'PMID' else f"https://clinicaltrials.gov/study/{f['id']}"
    return f"{f['tipo']} {f['id']}", u, f['verificata']

def refs():
    seen = {}
    def w(o):
        if isinstance(o, dict):
            if 'tipo' in o and 'id' in o and 'verificata' in o: seen[(o['tipo'], o['id'])] = seen.get((o['tipo'], o['id']), True) and o['verificata']
            for v in o.values(): w(v)
        elif isinstance(o, list):
            for v in o: w(v)
    w(M); return seen

def foot(c, doc):
    c.saveState(); c.setFont('Body', 7); c.setFillColor(colors.grey)
    c.drawString(2*cm, 1.1*cm, 'OncoPlatform · rapporto di sintesi: non è un consiglio medico né una raccomandazione terapeutica')
    c.drawRightString(A4[0]-2*cm, 1.1*cm, f'pag. {doc.page}'); c.restoreState()

doc = SimpleDocTemplate(f'{R}/reports/{mid}.pdf', pagesize=A4, leftMargin=2*cm, rightMargin=2*cm, topMargin=2*cm, bottomMargin=1.8*cm,
                        title=S['titolo'], author='OncoPlatform', subject='Rapporto di sintesi simil-metanalisi')
E_ = []
E_ += [Spacer(1, 1.5*cm), P(S['titolo'], T0), P(S['sottotitolo'], H2), P('OncoPlatform · data del rapporto: ' + S['data'], B), Spacer(1, .4*cm)]
E_ += [P('Avvertenza. Questo rapporto riassume la letteratura per scopo di ricerca e verifica delle fonti. Non contiene raccomandazioni terapeutiche, non indica dosi come indicazione e non sostituisce il parere di un medico. Le dosi, quando compaiono, sono quelle degli studi citati.', st('av', fontSize=8, leading=11, textColor=colors.HexColor('#7a2e2e')))]
E_ += [P('Riassunto', H1), P(S['abstract'])]
E_ += [P('1. Introduzione', H1), P(S['introduzione'])]

E_ += [P('2. Metodi', H1), P('2.1 Disegno e quesito', H2)]
for t in S['metodi_specifici']: E_.append(P('• ' + t))
E_ += [P('2.2 Livelli di prova', H2), P("Ogni affermazione è classificata come in vitro, ex vivo, animale, clinico o ipotesi. Una stessa conclusione non viene mai generalizzata da un livello all'altro: ciò che è dimostrato nel topo resta tale finché non è confermato nell'uomo.")]
E_ += [P('2.3 Tre giri di verifica delle fonti', H2),
       P("Giro 1: rilettura diretta dei record su PubMed e sul registro dei trial. Giro 2: confronto di ogni identificativo con titolo e abstract da un revisore indipendente, con correzione degli errori (ad esempio attribuzioni errate di bersagli o di studi). Giro 3: controllo indipendente delle affermazioni negative (\"nessun RCT trovato\") con query alternative e rilettura dei record di registro. Una fonte è 'verificata' solo se riletta; in caso contrario resta 'non verificata'. Nessun identificativo è inventato: dove manca si scrive 'fonte non reperita'. I lavori ritrattati sono esclusi."),
       P('2.4 Sintesi dei dati', H2),
       P("La sintesi è narrativa. Dove tre o più RCT con lo stesso disegno riportano lo stesso esito, è calcolata una stima combinata descrittiva a effetti fissi con metodo inverso della varianza, a partire dagli HR e dagli intervalli di confidenza pubblicati (errore standard = (ln limite superiore − ln limite inferiore)/3,92). Questo calcolo non sostituisce un'analisi a livello di paziente, non valuta l'eterogeneità in modo formale e non tiene conto di bias di pubblicazione; è confrontato con le analisi combinate pubblicate.")]

E_ += [P('3. Risultati', H1)]
for r in S['risultati']:
    E_ += [P(r['h'], H2), P(r['p'])]
FO = S.get('forest')
if FO:
  rows = [(a, b, c, d, False) for a, b, c, d in FO['righe']]
  pm = pool(rows); rows.append(('Stima combinata descrittiva', pm[0], pm[1], pm[2], True))
  E_ += [P('Figura 1. ' + FO['titolo'] + '.', H2), forest(rows, FO['sinistra'], FO['destra']),
       P("Stima combinata a effetti fissi (calcolo descrittivo di questo rapporto): HR %s (IC 95%% %s-%s). %s L'eterogeneità non è stata testata in modo formale." % (tuple(f'{v:.2f}'.replace('.', ',') for v in pm) + (FO['riferimento_pubblicato'],)), SM)]

E_ += [P('Tabella 1. Studi e tentativi censiti nella scheda', H2)]
tr = [[Paragraph(x, SMB) for x in ('Composto', 'Fase / disegno', 'Esito', 'Ragione / note', 'Fonte')]]
for t in M['tentativi']:
    s_ = src(t.get('fonte')); alt = [src(a) for a in (t.get('altre_fonti') or [])]
    ft = (f"{s_[0]}{'' if s_[2] else ' (non verif.)'}" if s_ else '—') + ''.join(f"; {a[0]}{'' if a[2] else ' (nv)'}" for a in alt if a)
    tr.append([P(t['composto'], SM), P(t['fase'], SM), P(t['esito'], SM), P(t['ragione'], SM), P(ft, SM)])
E_.append(tab(tr, [3.1*cm, 2.6*cm, 4*cm, 4.2*cm, 3.1*cm]))

E_ += [P('4. Discussione', H1), P(S['discussione'])]
E_ += [P('5. Limiti e vantaggi', H1), P('5.1 Vantaggi di questo tipo di lavoro', H2)]
for t in S.get('vantaggi') or ["Verifica esplicita dell'affermazione di partenza invece della sua assunzione.",
          'Livelli di prova dichiarati per ogni affermazione, che evitano di trasferire il dato preclinico alla clinica.',
          'Tre giri di verifica con un revisore indipendente: nella presente analisi hanno individuato attribuzioni errate di bersagli, di studi e un identificativo errato.',
          'Registro dei trial letto insieme alla letteratura: emergono studi terminati, ritirati o non pubblicati, cioè il rischio di bias di pubblicazione.',
          'Sintesi quantitativa trasparente, riproducibile dagli intervalli pubblicati, e confronto con le analisi combinate esistenti.',
          'Le lacune sono tradotte in domande con criteri di falsificazione, invece di essere presentate come promettenti perché poco studiate.']:
    E_.append(P('• ' + t))
E_.append(P('5.2 Limiti', H2))
LIM_DEFAULT = ["Non è una revisione sistematica secondo PRISMA: non c'è un protocollo registrato a priori, né una ricerca esaustiva con doppia selezione indipendente; le ricerche sono per parole chiave e non sono stati interrogati Embase, Cochrane CENTRAL e letteratura grigia.",
          "I dati sono estratti da abstract e record di registro, non dai testi integrali: i dettagli di metodo, gli esiti secondari e i rischi di bias dei singoli studi non sono stati valutati con strumenti formali (ad esempio RoB 2).",
          "La stima combinata riguarda tre trial con lo stesso sponsor e lo stesso disegno; usa gli HR pubblicati, non i dati individuali, e non misura l'eterogeneità né il bias di pubblicazione.",
          "Le affermazioni negative (\"non trovato\") dipendono dalle query usate e non equivalgono a prova di assenza.",
          "Il giro 2 e il giro 3 sono stati svolti con revisori automatici supervisionati; gli errori residui sono possibili, in particolare sui testi non letti per intero. Alcune fonti restano 'non verificate' e sono indicate come tali.",
          "Dati di congresso o di rassegne secondarie (ad esempio REDUSE) non sono stati riletti alla fonte e non sono equiparabili a pubblicazioni peer-reviewed.",
          "Evidenza preclinica e clinica non sono sommabili: un'analisi quantitativa unica per integratori non è possibile, perché mancano studi clinici con esiti scheletrici."]
for t in S.get('limiti') or LIM_DEFAULT:
    E_.append(P('• ' + t))

E_ += [P('6. Valutazione oggettiva dei risultati', H1), P(S['valutazione_metodo'])]
vr = [[Paragraph(x, SMB) for x in ('Domanda', 'Giudizio', 'Certezza', 'Motivazione')]]
for v in S['valutazione']:
    vr.append([P(v['domanda'], SM), P(v['giudizio'], SM), P(v['certezza'], SM), P(v['motivazione'], SM)])
E_ += [P('Tabella 2. Giudizi e certezza dell\'evidenza per domanda', H2), tab(vr, [3.3*cm, 5.6*cm, 2.6*cm, 5.5*cm])]
E_ += [P('Sintesi della valutazione', H2)] + [P('• ' + t) for t in S['valutazione_sintesi']]
E_ += [P('7. Conclusioni', H1)] + [P('• ' + t) for t in S['conclusioni']]
E_ += [P('8. Domande aperte (passo 6 della scheda)', H1)]
for b in M['buchi']:
    al = ', '.join(f"{a['tipo']} {a['id']}{'' if a['verificata'] else ' (non verificata)'}" for a in (b.get('altre_fonti') or []))
    E_ += [P(b['domanda'], H2), P('Verifica: ' + b['verifica'], SM), P('Disegno: ' + b['disegno'], SM), P('Falsificazione: ' + b['falsificazione'], SM)]
    if al: E_.append(P('Fonti collegate: ' + al, SM))
E_ += [P('Rendiconto di verifica della scheda', H1), P(M['note'].split('Rendiconto di verifica:')[-1].strip(), SM)]
E_ += [P('Riferimenti', H1), P("Elenco degli identificativi citati nella scheda. 'verificata' = record riletto da me (giro 1) o confrontato con titolo e abstract o registro da un revisore indipendente (giro 2); 'non verificata' = fonte secondaria o non riletta; un identificativo risulta verificata solo se lo è in tutte le occorrenze. I titoli e gli abstract sono nei rispettivi record.", SM)]
rf = refs()
rr = [[Paragraph(x, SMB) for x in ('Identificativo', 'Stato', 'Collegamento')]]
for (t, i), v in sorted(rf.items(), key=lambda z: (z[0][0], z[0][1])):
    u = f"https://pubmed.ncbi.nlm.nih.gov/{i}/" if t == 'PMID' else f"https://clinicaltrials.gov/study/{i}"
    rr.append([P(f'{t} {i}', SM), P('verificata' if v else 'non verificata', SM), P(u, SM)])
E_.append(tab(rr, [3*cm, 3*cm, 11*cm]))
doc.build(E_, onFirstPage=foot, onLaterPages=foot)
print('ok', f'{R}/reports/{mid}.pdf', os.path.getsize(f'{R}/reports/{mid}.pdf'))
