# Le statistiche della città per il riquadro "Statistiche" dell'app: public/data/statistiche.json.
#
#   python3 tools/statistiche.py
#
# Legge il censimento (edifici, villette, spazi aperti), i lotti, i quartieri e le linee degli autobus e calcola le cifre una volta
# sola, così l'app non deve scaricare i 7 MB del censimento per mostrarle. Settori, servizi e distanze usano le stesse regole di
# tools/analisi_citta.py. Le distanze sono in linea d'aria, in metri, dal centro del lotto abitato all'edificio più vicino.
import collections
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from analisi_citta import ALIMENTARI, FOOD, carica, centro_path, conteggi, dist, macro

DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data')

# Quota dei residenti che lavora: serve solo a stimare i pendolari. Per una città italiana è circa il 40-45%.
TASSO_OCCUPATI = 0.42

GRUPPI_COMMERCIO = [
    ('Bar, ristoranti e pizzerie', lambda r: r in FOOD and r not in ('mensa', 'panetteria e panificio')),
    ('Mense', lambda r: r == 'mensa'),
    ('Supermercati e alimentari', lambda r: r in ALIMENTARI or r == 'panetteria e panificio' or re.search(r'alimentar|vini', r)),
    ('Farmacie, ottica e salute', lambda r: re.search(r'farmac|ottic|erborist|sanitari|ortopedi', r)),
    ('Abbigliamento, scarpe e accessori', lambda r: re.search(r'abbigliament|calzatur|intimo|gioiell|pelletter|borse|accessori|orolog|sartoria|merceria', r)),
    ('Casa, arredo e fai da te', lambda r: re.search(r'arredament|casaling|ferrament|colorific|giardinagg|fior|elettrodomestic|mobili|tessuti|illuminazione|ceramic', r)),
    ('Elettronica e telefonia', lambda r: re.search(r'elettronic|telefon|videogioc|informatic|computer', r)),
    ('Libri, giochi, sport e tempo libero', lambda r: re.search(r'libr|cartoler|edicola|giocattol|strumenti musical|sport|bicicl|hobby|tabac|ricevitoria|fotograf|dischi|cultura', r)),
    ('Servizi alla persona', lambda r: re.search(r'parrucch|barbier|estetic|cura della persona|lavanderi|copister|profumer|tatuagg|animali', r)),
    ('Auto, moto e carburanti', lambda r: re.search(r'carburant|auto|moto|pneumatic|ricambi', r)),
]

CLASSI_DIPENDENTI = [('0–1', 0, 1), ('2–9', 2, 9), ('10–49', 10, 49), ('50–249', 50, 249), ('250 e più', 250, 10 ** 9)]
FASCE_PIANI = [('1', 1, 1), ('2', 2, 2), ('3–4', 3, 4), ('5–6', 5, 6), ('7–9', 7, 9), ('10–12', 10, 12), ('13 e più', 13, 99)]


def area_path(path):
    """Area di un contorno SVG; i buchi hanno il verso opposto e si sottraggono da soli."""
    tot = 0.0
    for sub in re.split(r'[MZ]', path):
        n = list(map(float, re.findall(r'-?\d+\.?\d*', sub)))
        p = list(zip(n[0::2], n[1::2]))
        if len(p) >= 3:
            tot += sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2
    return abs(tot)


def gruppo_commercio(ramo):
    r = (ramo or '').lower()
    for nome, regola in GRUPPI_COMMERCIO:
        if regola(r):
            return nome
    return 'Altri negozi'


def percentile(coppie, totale, q):
    """Valore sotto cui sta la quota q del peso: coppie (valore, peso) già ordinate."""
    acc = 0
    for v, w in coppie:
        acc += w
        if acc >= q * totale:
            return v
    return coppie[-1][0] if coppie else 0


def r1(x):
    return round(x, 1)


def maiuscola(s):
    return s[0].upper() + s[1:]


def main():
    cens = carica('censimento.json')
    vil = carica('censimento_villette.json')
    E, S, V = cens['edifici'], cens['spazi_aperti'], vil['villette']
    lots = carica('lots.json')
    quarters = carica('quarters.json')
    bus = carica('bus.json')
    places = {p['id']: p for p in carica('places.json')}
    places.update({p['id']: p for p in carica('perimetri.json') if p.get('kind') == 'footprint'})
    tot = cens['riepilogo']['Totale']
    abitanti = tot['abitanti']

    # ---------------------------------------------------------------- imprese: una voce per azienda, con il suo settore
    imprese = []   # (nome, ramo, settore, dipendenti, edificio)
    addetti_settore = collections.Counter()
    for e in E:
        uso_azienda = {}
        for f in e.get('piani') or []:
            for fa in f.get('aziende') or []:
                uso_azienda.setdefault(fa['azienda'], f['destinazione_uso'])
        assegnati = 0
        for a in e['aziende']:
            s = macro(a['ramo'], uso_azienda.get(a['azienda'], e['destinazione_uso']), e['nome'])
            imprese.append((a['azienda'], a['ramo'], s, a['dipendenti'], e))
            addetti_settore[s] += a['dipendenti']
            assegnati += a['dipendenti']
        if e['posti_di_lavoro'] > assegnati:
            addetti_settore[macro(None, e['destinazione_uso'], e['nome'])] += e['posti_di_lavoro'] - assegnati
    addetti_settore['manutenzione di spazi aperti'] += sum(s['posti_di_lavoro'] for s in S)
    imprese_settore = collections.Counter(s for _, _, s, _, _ in imprese)
    addetti_tot = sum(addetti_settore.values())

    settori = [{'nome': maiuscola(s), 'addetti': v, 'imprese': imprese_settore[s], 'quota': r1(100 * v / addetti_tot)}
               for s, v in addetti_settore.most_common()]

    rami_add, rami_imp = collections.Counter(), collections.Counter()
    for _, ramo, _, dip, _ in imprese:
        if ramo:
            rami_add[ramo] += dip
            rami_imp[ramo] += 1
    rami = [{'nome': maiuscola(r), 'addetti': v, 'imprese': rami_imp[r]} for r, v in rami_add.most_common(25)]

    dimensioni = []
    for nome, lo, hi in CLASSI_DIPENDENTI:
        sel = [d for _, _, _, d, _ in imprese if lo <= d <= hi]
        dimensioni.append({'classe': nome, 'imprese': len(sel), 'addetti': sum(sel)})
    dip_ord = sorted(d for _, _, _, d, _ in imprese)

    maggiori = [{'nome': n, 'ramo': r, 'dipendenti': d, 'edificio': e['nome'], 'quartiere': e['quartiere']}
                for n, r, _, d, e in sorted(imprese, key=lambda t: -t[3])[:15]]
    edifici_lavoro = [{'nome': e['nome'], 'quartiere': e['quartiere'], 'posti_di_lavoro': e['posti_di_lavoro'], 'imprese': len(e['aziende'])}
                      for e in sorted(E, key=lambda e: -e['posti_di_lavoro'])[:10]]

    # ---------------------------------------------------------------- commercio
    negozi = [(n, r, d, e) for n, r, s, d, e in imprese if s == 'commercio e ristorazione']
    grp_n, grp_add = collections.Counter(), collections.Counter()
    for _, r, d, _ in negozi:
        g = gruppo_commercio(r)
        grp_n[g] += 1
        grp_add[g] += d
    commercio_gruppi = [{'nome': g, 'esercizi': v, 'addetti': grp_add[g], 'ogni_10000_ab': r1(10000 * v / abitanti)} for g, v in grp_n.most_common()]
    commercio_rami = collections.Counter(r for _, r, _, _ in negozi if r)
    sup_negozi = sum(f['superficie_m2'] for e in E for f in e.get('piani') or [] if f['destinazione_uso'] == 'negozio')

    # ---------------------------------------------------------------- punti sulla mappa
    lot_c = {l['number']: centro_path(l['path']) for l in lots}
    lot_area = {l['number']: area_path(l['path']) for l in lots}

    def punto(e):
        for x in e['luoghi']:
            if x in places:
                b = places[x]['bbox']
                return (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        return lot_c.get(e['lotto'])

    pt = {e['codice']: punto(e) for e in E}
    case = [(l['number'], lot_c[l['number']], l['population'], l['quarter']) for l in lots if l['population'] > 0]

    def edifici_con(pred):
        return [pt[e['codice']] for e in E if pt[e['codice']] and pred(e)]

    servizi_punti = {
        'Fermata dell\'autobus': [(s['x'], s['y']) for s in bus['stops']],
        'Bar o ristorante': edifici_con(lambda e: any(a['ramo'] in FOOD and a['ramo'] != 'mensa' for a in e['aziende'])),
        'Supermercato o alimentari': edifici_con(lambda e: any(a['ramo'] in ALIMENTARI for a in e['aziende'])),
        'Scuola dell\'infanzia o primaria': edifici_con(lambda e: re.search(r'^(Scuola primaria|Scuola dell.infanzia)', e['nome'])),
        'Farmacia': edifici_con(lambda e: any(a['ramo'] == 'farmacia' or a['azienda'].startswith('Farmacia') for a in e['aziende'])),
        'Parco o giardino': [centro_path(places[s['luogo']]['path']) for s in S if s['tipo'] == 'verde' and s['luogo'] in places],
        'Medico (poliambulatorio, ospedale)': edifici_con(lambda e: re.search(r'^(Poliambulatorio|Casa della salute|Ospedale|Centro analisi)', e['nome'])),
        'Ospedale': edifici_con(lambda e: re.search(r'^Ospedale', e['nome'])),
    }
    dist_lotto = {nome: {n: min(dist(c, p) for p in pts) for n, c, _, _ in case} for nome, pts in servizi_punti.items()}

    accessibilita = []
    for nome, d in dist_lotto.items():
        coppie = sorted((d[n], pop) for n, _, pop, _ in case)
        entro = lambda m: r1(100 * sum(pop for x, pop in coppie if x <= m) / abitanti)
        accessibilita.append({'servizio': nome, 'punti': len(servizi_punti[nome]), 'mediana_m': round(percentile(coppie, abitanti, 0.5)),
                              'p90_m': round(percentile(coppie, abitanti, 0.9)), 'entro_400': entro(400), 'entro_800': entro(800), 'entro_1500': entro(1500)})

    # ---------------------------------------------------------------- quartieri
    q_lot = collections.defaultdict(list)
    for l in lots:
        q_lot[l['quarter']].append(l['number'])
    q_alloggi, q_lavoro, q_edifici, q_slp, q_liberi = (collections.Counter() for _ in range(5))
    for e in E:
        q_alloggi[e['quartiere']] += e['alloggi']
        q_lavoro[e['quartiere']] += e['posti_di_lavoro']
        q_edifici[e['quartiere']] += 1
        q_slp[e['quartiere']] += e['superficie_lorda_m2']
        q_liberi[e['quartiere']] += e.get('posti_liberi') or 0
    q_villette = collections.Counter()
    for v in V:
        q_alloggi[v['quartiere']] += v['alloggi']
        q_villette[v['quartiere']] += 1
        q_slp[v['quartiere']] += v['superficie_lorda_m2']
    for s in S:
        q_lavoro[s['quartiere']] += s['posti_di_lavoro']
    q_imprese = collections.Counter(e['quartiere'] for _, _, _, _, e in imprese)
    q_negozi = collections.Counter(e['quartiere'] for _, _, _, e in negozi)
    q_verde = collections.Counter()
    for s in S:
        if s['tipo'] in ('verde', 'giardino pensile', 'sport e tempo libero'):
            q_verde[s['quartiere']] += s['superficie_m2']

    def mediana_q(nome, numeri):
        coppie = sorted((dist_lotto[nome][n], pop) for n, _, pop, _ in case if n in numeri)
        return round(percentile(coppie, sum(p for _, p in coppie), 0.5)) if coppie else None

    quartieri = []
    for q in quarters:
        nome = q['name']
        ha = sum(lot_area[n] for n in q_lot[nome]) / 10000
        ab = q['population']
        numeri = set(q_lot[nome])
        quartieri.append({
            'nome': nome, 'campagna': q['rural'], 'colore': q['color'],
            'superficie_ha': r1(ha), 'lotti': len(numeri),
            'abitanti': ab, 'alloggi': q_alloggi[nome], 'densita_ab_km2': round(ab / ha * 100) if ha else 0,
            'edifici': q_edifici[nome], 'villette': q_villette[nome], 'superficie_lorda_m2': round(q_slp[nome]),
            'posti_di_lavoro': q_lavoro[nome], 'posti_liberi': q_liberi[nome], 'imprese': q_imprese[nome], 'esercizi_commerciali': q_negozi[nome],
            'lavoro_ogni_100_ab': round(100 * q_lavoro[nome] / ab) if ab >= 100 else None,   # sotto i 100 abitanti il rapporto non dice nulla
            'verde_m2': round(q_verde[nome]),
            'farmacia_m': mediana_q('Farmacia', numeri), 'fermata_m': mediana_q('Fermata dell\'autobus', numeri),
            'alimentari_m': mediana_q('Supermercato o alimentari', numeri), 'scuola_m': mediana_q('Scuola dell\'infanzia o primaria', numeri),
        })
    quartieri.sort(key=lambda q: -q['abitanti'])
    dormitorio = [q for q in quartieri if q['abitanti'] >= 500 and (q['lavoro_ogni_100_ab'] or 0) < 15]

    # ---------------------------------------------------------------- edilizia e territorio
    sup_terr_m2 = sum(lot_area.values())
    impronta = sum(e['superficie_impronta_m2'] for e in E) + sum(v['superficie_impronta_m2'] for v in V)
    slp = tot['superficie_lorda_m2'] + vil['riepilogo']['Totale']['superficie_lorda_m2']
    fasce = []
    for nome, lo, hi in FASCE_PIANI:
        sel = [e for e in E if lo <= e['piani_totali'] <= hi]
        fasce.append({'fascia': nome, 'edifici': len(sel), 'villette': len(V) if lo <= 2 <= hi else 0,
                      'superficie_lorda_m2': round(sum(e['superficie_lorda_m2'] for e in sel))})
    alti = [{'nome': e['nome'], 'quartiere': e['quartiere'], 'piani': e['piani_totali'], 'altezza_m': e.get('altezza_m') or round(e['piani_totali'] * 3.5, 1)}
            for e in sorted(E, key=lambda e: (-e['piani_totali'], -e['superficie_lorda_m2']))[:10]]
    usi = [{'uso': u, **v} for u, v in sorted(tot['per_destinazione_uso'].items(), key=lambda kv: -kv[1]['superficie_lorda_m2'])]
    usi.append({'uso': 'villette', 'edifici': len(V), 'superficie_lorda_m2': vil['riepilogo']['Totale']['superficie_lorda_m2'], 'posti_di_lavoro': 0, 'attivita': 0})
    usi.sort(key=lambda u: -u['superficie_lorda_m2'])
    spazi = collections.defaultdict(lambda: {'numero': 0, 'superficie_m2': 0, 'posti_di_lavoro': 0})
    for s in S:
        spazi[s['tipo']]['numero'] += 1
        spazi[s['tipo']]['superficie_m2'] += s['superficie_m2']
        spazi[s['tipo']]['posti_di_lavoro'] += s['posti_di_lavoro']
    spazi_aperti = [{'tipo': maiuscola(t), **v} for t, v in sorted(spazi.items(), key=lambda kv: -kv[1]['superficie_m2'])]
    verde = sum(s['superficie_m2'] for s in S if s['tipo'] == 'verde')
    abitanti_villette = vil['riepilogo']['Totale']['abitanti']
    alloggi_tot = tot['alloggi']

    # ---------------------------------------------------------------- servizi
    cont, _ = conteggi(E, S)
    servizi = [{'nome': maiuscola(k), 'numero': v, 'ogni_10000_ab': r1(10000 * v / abitanti)} for k, v in cont.items()]

    # ---------------------------------------------------------------- mobilità
    fermate = [(s['x'], s['y']) for s in bus['stops']]
    lavoro_pts = [(pt[e['codice']], e['posti_di_lavoro']) for e in E if e['posti_di_lavoro'] and pt[e['codice']]]
    add_tot_pts = sum(w for _, w in lavoro_pts)
    add_400 = sum(w for p, w in lavoro_pts if min(dist(p, f) for f in fermate) <= 400)
    linee = [{'sigla': l['short'], 'nome': l['name'], 'colore': l['color'], 'km': r1(l['lengthM'] / 1000), 'fermate': len(l['stops']), 'circolare': l['circular']}
             for l in bus['lines']]
    baricentro = (sum(p[0] * w for p, w in lavoro_pts) / add_tot_pts, sum(p[1] * w for p, w in lavoro_pts) / add_tot_pts)
    dist_bar = sorted((dist(c, baricentro), pop) for _, c, pop, _ in case)
    occupati = round(abitanti * TASSO_OCCUPATI)

    mobilita = {
        'linee': linee,
        'fermate': len(bus['stops']),
        'km_linee': r1(sum(l['lengthM'] for l in bus['lines']) / 1000),
        'residenti_entro_400_fermata': next(a['entro_400'] for a in accessibilita if a['servizio'].startswith('Fermata')),
        'addetti_entro_400_fermata': r1(100 * add_400 / add_tot_pts),
        'distanza_mediana_dal_lavoro_m': round(percentile(dist_bar, abitanti, 0.5)),
        'residenti_oltre_3km_dal_lavoro': r1(100 * sum(pop for x, pop in dist_bar if x > 3000) / abitanti),
        'tasso_occupati': TASSO_OCCUPATI,
        'occupati_residenti': occupati,
        'pendolari_in_entrata': max(0, tot['posti_di_lavoro'] - occupati),
    }

    # ---------------------------------------------------------------- panoramica
    panoramica = {
        'abitanti': abitanti,
        'abitanti_in_villette': abitanti_villette,
        'abitanti_in_palazzi': abitanti - abitanti_villette,
        'alloggi': alloggi_tot,
        'abitanti_per_alloggio': round(abitanti / alloggi_tot, 2),
        'superficie_mappa_km2': 49,
        'superficie_lotti_km2': r1(sup_terr_m2 / 1e6),
        'densita_ab_km2': round(abitanti / (sup_terr_m2 / 1e6)),
        'quartieri': len(quarters),
        'quartieri_campagna': sum(1 for q in quarters if q['rural']),
        'lotti': len(lots),
        'lotti_abitati': len(case),
        'edifici': len(E),
        'villette': len(V),
        'spazi_aperti': len(S),
        'superficie_lorda_m2': round(slp),
        'superficie_lorda_per_abitante_m2': round(slp / abitanti),
        'impronta_m2': round(impronta),
        'indice_copertura': r1(100 * impronta / sup_terr_m2),
        'indice_utilizzazione': round(slp / sup_terr_m2, 2),
        'posti_di_lavoro': tot['posti_di_lavoro'],
        'addetti_con_spazi_aperti': addetti_tot,
        'posti_liberi': tot['posti_liberi'],
        'posti_ogni_100_ab': round(100 * tot['posti_di_lavoro'] / abitanti),
        'imprese': len(imprese),
        'rami': len(rami_add),
        'addetti_per_impresa_mediana': dip_ord[len(dip_ord) // 2],
        'addetti_per_impresa_media': r1(sum(dip_ord) / len(dip_ord)),
        'esercizi_commerciali': len(negozi),
        'esercizi_ogni_1000_ab': r1(1000 * len(negozi) / abitanti),
        'superficie_negozi_m2': round(sup_negozi),
        'verde_pubblico_m2': round(verde),
        'verde_per_abitante_m2': r1(verde / abitanti),
        'linee_autobus': len(bus['lines']),
        'fermate': len(bus['stops']),
    }

    out = {
        'generato_da': 'tools/statistiche.py',
        'panoramica': panoramica,
        'settori': settori,
        'rami': rami,
        'dimensioni_imprese': dimensioni,
        'maggiori_imprese': maggiori,
        'edifici_piu_addetti': edifici_lavoro,
        'commercio': {'gruppi': commercio_gruppi, 'rami': [{'nome': maiuscola(r), 'esercizi': v} for r, v in commercio_rami.most_common(20)],
                      'tipi_diversi': len(commercio_rami)},
        'quartieri': quartieri,
        'quartieri_dormitorio': [q['nome'] for q in dormitorio],
        'servizi': servizi,
        'accessibilita': accessibilita,
        'edilizia': {'fasce_piani': fasce, 'piu_alti': alti, 'usi': usi},
        'spazi_aperti': spazi_aperti,
        'mobilita': mobilita,
    }
    with open(os.path.join(DATA, 'statistiche.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(json.dumps(panoramica, ensure_ascii=False, indent=1))
    print('settori', [(s['nome'], s['addetti'], s['imprese']) for s in settori])
    print('commercio', [(g['nome'], g['esercizi']) for g in commercio_gruppi])


if __name__ == '__main__':
    main()
