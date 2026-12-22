import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AreaHighlight, CityStats, QuarterStats } from '../types';
import { USE_LABEL } from './sidebar/CensusPanel';

interface StatsPanelProps {
  onClose: () => void;
  onHoverArea: (area: AreaHighlight) => void;
}

type Tab = 'panoramica' | 'economia' | 'commercio' | 'quartieri' | 'servizi' | 'edilizia' | 'mobilita';
const TABS: [Tab, string][] = [
  ['panoramica', 'Panoramica'],
  ['economia', 'Lavoro e imprese'],
  ['commercio', 'Commercio'],
  ['quartieri', 'Quartieri'],
  ['servizi', 'Servizi e distanze'],
  ['edilizia', 'Edilizia e territorio'],
  ['mobilita', 'Mobilità'],
];

// separatore delle migliaia anche a 4 cifre: nelle colonne i numeri restano allineati e confrontabili
const dec = (value: number, digits = 1) => {
  const [int, frac = ''] = Math.abs(value).toFixed(digits).split('.');
  const decimals = frac.replace(/0+$/, '');
  return `${value < 0 ? '−' : ''}${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${decimals ? `,${decimals}` : ''}`;
};
const n = (value: number) => dec(value, 0);
const pct = (value: number) => `${dec(value)}%`;
const metres = (value: number | null) => (value == null ? '—' : value >= 1000 ? `${dec(value / 1000)} km` : `${n(value)} m`);
const hectares = (m2: number) => `${dec(m2 / 10000)} ha`;

let cache: Promise<CityStats> | null = null;
function loadStats(): Promise<CityStats> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/statistiche.json`).then((response) => {
    if (!response.ok) throw new Error(`Impossibile caricare data/statistiche.json (${response.status})`);
    return response.json() as Promise<CityStats>;
  });
  cache.catch(() => (cache = null));
  return cache;
}

/** Il riquadro delle statistiche: si apre sopra la mappa, a schede. */
export default function StatsPanel({ onClose, onHoverArea }: StatsPanelProps) {
  const [stats, setStats] = useState<CityStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('panoramica');
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    loadStats()
      .then(setStats)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)));
  }, []);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [tab]);

  return (
    <div className="stats-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="stats-panel card" role="dialog" aria-modal="true" aria-labelledby="stats-title">
        <header className="stats-header">
          <div>
            <h1 id="stats-title">Statistiche di Città Radiale</h1>
            <div className="subtitle">Dal censimento di edifici, villette, spazi aperti e linee degli autobus</div>
          </div>
          <button ref={closeRef} type="button" className="collapse-button" title="Chiudi (Esc)" aria-label="Chiudi" onClick={onClose}>
            ×
          </button>
        </header>
        <nav className="stats-tabs" role="tablist">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-active' : undefined} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="stats-body" ref={bodyRef}>
          {error && <p className="empty">{error}. Rilanciare python3 tools/statistiche.py.</p>}
          {!error && !stats && <p className="empty">Caricamento…</p>}
          {stats && tab === 'panoramica' && <Overview stats={stats} />}
          {stats && tab === 'economia' && <Economy stats={stats} />}
          {stats && tab === 'commercio' && <Commerce stats={stats} />}
          {stats && tab === 'quartieri' && <Quarters stats={stats} onHoverArea={onHoverArea} />}
          {stats && tab === 'servizi' && <Services stats={stats} />}
          {stats && tab === 'edilizia' && <Building stats={stats} />}
          {stats && tab === 'mobilita' && <Mobility stats={stats} />}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ pezzi comuni

function Tiles({ items }: { items: [string, string, string?][] }) {
  return (
    <dl className={items.length % 4 === 0 ? 'stats-tiles is-four' : 'stats-tiles'}>
      {items.map(([label, value, note]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="stats-value">{value}</dd>
          {note && <dd className="stats-note">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="stats-block">
      <h2>{title}</h2>
      {note && <p className="stats-caption">{note}</p>}
      {children}
    </section>
  );
}

interface BarRow {
  key: string;
  label: ReactNode;
  value: number;
  text: string;
  detail?: string;
}

/** Barre orizzontali: una sola misura, lunghezza proporzionale al valore più grande (o a `max`). */
function Bars({ rows, max }: { rows: BarRow[]; max?: number }) {
  const top = max ?? Math.max(...rows.map((row) => row.value), 1);
  return (
    <div className="stats-bars">
      {rows.map((row) => (
        <div key={row.key} className="stats-bar-row" title={row.detail ? `${row.text} · ${row.detail}` : row.text}>
          <span className="stats-bar-label">{row.label}</span>
          <span className="stats-bar-track">
            <span className="stats-bar-fill" style={{ width: `${(100 * row.value) / top}%` }} />
          </span>
          <span className="stats-bar-value">{row.text}</span>
          <span className="stats-bar-detail">{row.detail}</span>
        </div>
      ))}
    </div>
  );
}

interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  sort?: (row: T) => number | string | null;
  numeric?: boolean;
  title?: string;
}

/** Una tabella; cliccando l'intestazione di una colonna ordinabile si ordina (di nuovo: al contrario). */
function Table<T>({ rows, columns, rowKey, onRowHover, initialSort }: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowHover?: (row: T | null) => void;
  initialSort?: string;
}) {
  const [sortKey, setSortKey] = useState<string | undefined>(initialSort);
  const [ascending, setAscending] = useState(false);
  const sorted = useMemo(() => {
    const get = columns.find((c) => c.key === sortKey)?.sort;
    if (!get) return rows;
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      if (x == null) return 1;
      if (y == null) return -1;
      const cmp = typeof x === 'string' ? x.localeCompare(String(y), 'it') : x - (y as number);
      return ascending ? cmp : -cmp;
    });
  }, [rows, columns, sortKey, ascending]);

  const clickHeader = (column: Column<T>) => {
    if (!column.sort || rows.length === 0) return;
    if (column.key === sortKey) setAscending(!ascending);
    else {
      setSortKey(column.key);
      setAscending(typeof column.sort(rows[0]) === 'string');
    }
  };

  return (
    <div className="stats-table-wrap">
      <table className="stats-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={[column.numeric ? 'num' : '', column.sort ? 'sortable' : ''].join(' ')}
                title={column.title}
                aria-sort={column.key === sortKey ? (ascending ? 'ascending' : 'descending') : undefined}
                onClick={() => clickHeader(column)}
              >
                {column.label}
                {column.key === sortKey && <span aria-hidden="true">{ascending ? ' ▲' : ' ▼'}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody onMouseLeave={onRowHover && (() => onRowHover(null))}>
          {sorted.map((row) => (
            <tr key={rowKey(row)} onMouseEnter={onRowHover && (() => onRowHover(row))}>
              {columns.map((column) => (
                <td key={column.key} className={column.numeric ? 'num' : undefined}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QuarterName({ q }: { q: QuarterStats }) {
  return (
    <span className="stats-quarter">
      <span className="swatch" style={{ background: q.colore }} aria-hidden="true" />
      {q.nome}
    </span>
  );
}

// ------------------------------------------------------------------ schede

function Overview({ stats }: { stats: CityStats }) {
  const p = stats.panoramica;
  const m = stats.mobilita;
  const topSector = stats.settori[0];
  const dormitory = stats.quartieri.filter((q) => stats.quartieri_dormitorio.includes(q.nome));
  const dormitoryPeople = dormitory.reduce((sum, q) => sum + q.abitanti, 0);
  const allWorkers = stats.dimensioni_imprese.reduce((s, d) => s + d.addetti, 0);
  const bigWorkers = stats.dimensioni_imprese.filter((d) => d.classe === '50–249' || d.classe === '250 e più').reduce((s, d) => s + d.addetti, 0);
  const pharmacy = stats.accessibilita.find((a) => a.servizio === 'Farmacia');
  const inhabitedQuarters = stats.quartieri.filter((q) => q.abitanti > 0).length;

  return (
    <>
      <Block title="Popolazione e case">
        <Tiles
          items={[
            ['Abitanti', n(p.abitanti), `in ${inhabitedQuarters} quartieri abitati su ${p.quartieri}`],
            ['Nelle villette', n(p.abitanti_in_villette), `${pct((100 * p.abitanti_in_villette) / p.abitanti)} · ${n(p.villette)} villette`],
            ['Nei palazzi', n(p.abitanti_in_palazzi), pct((100 * p.abitanti_in_palazzi) / p.abitanti)],
            ['Alloggi', n(p.alloggi), `${dec(p.abitanti_per_alloggio, 2)} abitanti per alloggio`],
            ['Densità', `${n(p.densita_ab_km2)} ab./km²`, `sui ${dec(p.superficie_lotti_km2)} km² dei lotti`],
            ['Lotti abitati', n(p.lotti_abitati), `su ${n(p.lotti)} lotti`],
          ]}
        />
      </Block>
      <Block title="Lavoro e imprese">
        <Tiles
          items={[
            ['Posti di lavoro', n(p.posti_di_lavoro), `${p.posti_ogni_100_ab} ogni 100 abitanti`],
            ['Imprese ed enti', n(p.imprese), `${n(p.rami)} rami di attività diversi`],
            ['Addetti per impresa', dec(p.addetti_per_impresa_media), `media · mediana ${p.addetti_per_impresa_mediana}`],
            ['Posti liberi', n(p.posti_liberi), 'spazio per altre imprese, non occupato'],
            ['Occupati residenti', n(m.occupati_residenti), `stima: ${n(m.tasso_occupati * 100)}% degli abitanti`],
            ['Pendolari in entrata', n(m.pendolari_in_entrata), 'stima: posti di lavoro meno occupati residenti'],
          ]}
        />
      </Block>
      <Block title="Commercio, verde e trasporti">
        <Tiles
          items={[
            ['Esercizi commerciali', n(p.esercizi_commerciali), `${dec(p.esercizi_ogni_1000_ab)} ogni 1.000 abitanti`],
            ['Superficie dei negozi', `${n(p.superficie_negozi_m2 / 1000)} mila m²`, `${dec(p.superficie_negozi_m2 / p.abitanti)} m² per abitante`],
            ['Verde pubblico', hectares(p.verde_pubblico_m2), `${dec(p.verde_per_abitante_m2)} m² per abitante (standard: 9)`],
            ['Linee autobus', n(p.linee_autobus), `${dec(m.km_linee)} km · ${n(p.fermate)} fermate`],
            ['Residenti vicini al bus', pct(m.residenti_entro_400_fermata), 'entro 400 m da una fermata'],
            ['Edifici', n(p.edifici), `più ${n(p.villette)} villette e ${p.spazi_aperti} spazi aperti`],
          ]}
        />
      </Block>
      <Block title="In sintesi">
        <ul className="stats-findings">
          <li>
            Il settore più grande è <strong>{topSector.nome.toLowerCase()}</strong>, con il {pct(topSector.quota)} dei posti di lavoro ({n(topSector.addetti)}{' '}
            addetti).
          </li>
          <li>
            Le imprese da 50 addetti in su danno lavoro al <strong>{pct((100 * bigWorkers) / allWorkers)}</strong> degli addetti delle imprese; metà delle imprese ha{' '}
            {p.addetti_per_impresa_mediana} addetti o meno.
          </li>
          <li>
            Con circa {n(m.occupati_residenti)} occupati residenti per {n(p.posti_di_lavoro)} posti, la città attira circa{' '}
            <strong>{n(m.pendolari_in_entrata)} pendolari</strong> ogni giorno.
          </li>
          <li>
            {dormitory.length} quartieri sono <strong>quartieri dormitorio</strong> (meno di 15 posti di lavoro ogni 100 abitanti): {n(dormitoryPeople)}{' '}
            abitanti, il {pct((100 * dormitoryPeople) / p.abitanti)} della città.
          </li>
          {pharmacy && (
            <li>
              La farmacia è il servizio di quartiere più lontano dalle case: mediana {metres(pharmacy.mediana_m)}, solo il {pct(pharmacy.entro_800)} dei
              residenti entro 800 m.
            </li>
          )}
          <li>Il verde pubblico è {dec(p.verde_per_abitante_m2)} m² per abitante, sotto i 9 m² dello standard italiano.</li>
          <li>
            Indice di copertura {pct(p.indice_copertura)} e indice di utilizzazione {dec(p.indice_utilizzazione, 2)} m²/m²: una città bassa e diffusa, con il{' '}
            {pct((100 * p.abitanti_in_villette) / p.abitanti)} degli abitanti nelle villette.
          </li>
        </ul>
      </Block>
    </>
  );
}

function Economy({ stats }: { stats: CityStats }) {
  const totalWorkers = stats.settori.reduce((s, x) => s + x.addetti, 0);
  const firmWorkers = stats.dimensioni_imprese.reduce((s, x) => s + x.addetti, 0);
  const totalFirms = stats.dimensioni_imprese.reduce((s, x) => s + x.imprese, 0);
  return (
    <>
      <Block title="Posti di lavoro per settore" note={`${n(totalWorkers)} addetti in tutto. Passare sopra una barra per la quota e le imprese.`}>
        <Bars
          rows={stats.settori.map((s) => ({
            key: s.nome,
            label: s.nome,
            value: s.addetti,
            text: n(s.addetti),
            detail: `${pct(s.quota)} · ${n(s.imprese)} imprese`,
          }))}
        />
      </Block>
      <Block title="Imprese per numero di addetti" note={`${n(totalFirms)} imprese ed enti con ${n(firmWorkers)} addetti.`}>
        <Table
          rows={stats.dimensioni_imprese}
          rowKey={(d) => d.classe}
          columns={[
            { key: 'classe', label: 'Addetti', render: (d) => d.classe },
            { key: 'imprese', label: 'Imprese', numeric: true, render: (d) => n(d.imprese) },
            { key: 'qi', label: 'Quota imprese', numeric: true, render: (d) => pct((100 * d.imprese) / totalFirms) },
            { key: 'addetti', label: 'Addetti', numeric: true, render: (d) => n(d.addetti) },
            { key: 'qa', label: 'Quota addetti', numeric: true, render: (d) => pct((100 * d.addetti) / firmWorkers) },
          ]}
        />
      </Block>
      <Block title="I 25 rami di attività con più addetti">
        <Bars rows={stats.rami.map((r) => ({ key: r.nome, label: r.nome, value: r.addetti, text: n(r.addetti), detail: `${n(r.imprese)} imprese` }))} />
      </Block>
      <Block title="Le imprese più grandi">
        <Table
          rows={stats.maggiori_imprese}
          rowKey={(m) => `${m.nome}-${m.edificio}-${m.quartiere}-${m.dipendenti}`}
          columns={[
            { key: 'nome', label: 'Impresa', render: (m) => m.nome },
            { key: 'ramo', label: 'Ramo', render: (m) => m.ramo ?? '—' },
            { key: 'q', label: 'Quartiere', render: (m) => m.quartiere },
            { key: 'd', label: 'Dipendenti', numeric: true, render: (m) => n(m.dipendenti) },
          ]}
        />
      </Block>
      <Block title="Gli edifici con più posti di lavoro">
        <Table
          rows={stats.edifici_piu_addetti}
          rowKey={(e) => `${e.nome}-${e.quartiere}-${e.posti_di_lavoro}`}
          columns={[
            { key: 'nome', label: 'Edificio', render: (e) => e.nome },
            { key: 'q', label: 'Quartiere', render: (e) => e.quartiere },
            { key: 'i', label: 'Imprese', numeric: true, render: (e) => n(e.imprese) },
            { key: 'p', label: 'Posti di lavoro', numeric: true, render: (e) => n(e.posti_di_lavoro) },
          ]}
        />
      </Block>
    </>
  );
}

function Commerce({ stats }: { stats: CityStats }) {
  const p = stats.panoramica;
  const c = stats.commercio;
  const workers = c.gruppi.reduce((s, g) => s + g.addetti, 0);
  const food = c.gruppi.find((g) => g.nome.startsWith('Bar'));
  const quarters = stats.quartieri
    .filter((q) => q.abitanti >= 300)
    .sort((a, b) => b.esercizi_commerciali / b.abitanti - a.esercizi_commerciali / a.abitanti);
  return (
    <>
      <Tiles
        items={[
          ['Esercizi commerciali', n(p.esercizi_commerciali), `${c.tipi_diversi} tipi diversi`],
          ['Ogni 1.000 abitanti', dec(p.esercizi_ogni_1000_ab), 'esercizi commerciali'],
          ['Addetti del commercio', n(workers), `${dec(workers / p.esercizi_commerciali)} per esercizio`],
          ['Superficie dei negozi', `${n(p.superficie_negozi_m2 / 1000)} mila m²`, 'piani con destinazione negozio'],
          ['Bar, ristoranti e pizzerie', n(food?.esercizi ?? 0), food ? `${dec(food.ogni_10000_ab)} ogni 10.000 abitanti` : undefined],
          ['Addetti per locale', n(p.posti_di_lavoro / Math.max(food?.esercizi ?? 1, 1)), 'posti di lavoro della città per ogni bar o ristorante'],
        ]}
      />
      <Block title="Esercizi per tipo" note="Passare sopra una barra per gli addetti e la frequenza ogni 10.000 abitanti.">
        <Bars
          rows={c.gruppi.map((g) => ({
            key: g.nome,
            label: g.nome,
            value: g.esercizi,
            text: n(g.esercizi),
            detail: `${n(g.addetti)} addetti · ${dec(g.ogni_10000_ab)} ogni 10.000 ab.`,
          }))}
        />
      </Block>
      <Block title="I 20 tipi di esercizio più diffusi">
        <Bars rows={c.rami.map((r) => ({ key: r.nome, label: r.nome, value: r.esercizi, text: n(r.esercizi) }))} />
      </Block>
      <Block title="Esercizi ogni 1.000 abitanti, per quartiere" note="Quartieri con almeno 300 abitanti.">
        <Bars
          rows={quarters.map((q) => ({
            key: q.nome,
            label: <QuarterName q={q} />,
            value: (1000 * q.esercizi_commerciali) / q.abitanti,
            text: dec((1000 * q.esercizi_commerciali) / q.abitanti),
            detail: `${n(q.esercizi_commerciali)} esercizi · ${n(q.abitanti)} ab.`,
          }))}
        />
      </Block>
    </>
  );
}

function Quarters({ stats, onHoverArea }: { stats: CityStats; onHoverArea: (area: AreaHighlight) => void }) {
  const [onlyInhabited, setOnlyInhabited] = useState(false);
  const rows = useMemo(() => (onlyInhabited ? stats.quartieri.filter((q) => q.abitanti > 0) : stats.quartieri), [stats, onlyInhabited]);
  const dormitory = new Set(stats.quartieri_dormitorio);
  useEffect(() => () => onHoverArea(null), [onHoverArea]);

  const columns: Column<QuarterStats>[] = [
    {
      key: 'nome',
      label: 'Quartiere',
      sort: (q) => q.nome,
      render: (q) => (
        <>
          <QuarterName q={q} />
          {dormitory.has(q.nome) && (
            <span className="stats-tag" title="Meno di 15 posti di lavoro ogni 100 abitanti">
              dormitorio
            </span>
          )}
          {q.campagna && <span className="stats-tag">campagna</span>}
        </>
      ),
    },
    { key: 'ab', label: 'Abitanti', numeric: true, sort: (q) => q.abitanti, render: (q) => n(q.abitanti) },
    { key: 'all', label: 'Alloggi', numeric: true, sort: (q) => q.alloggi, render: (q) => n(q.alloggi) },
    { key: 'ha', label: 'Superficie', numeric: true, sort: (q) => q.superficie_ha, render: (q) => `${dec(q.superficie_ha)} ha` },
    { key: 'dens', label: 'Ab./km²', numeric: true, sort: (q) => q.densita_ab_km2, render: (q) => n(q.densita_ab_km2), title: 'Abitanti per km² di lotti' },
    { key: 'ed', label: 'Edifici', numeric: true, sort: (q) => q.edifici, render: (q) => n(q.edifici), title: 'Edifici del censimento, villette escluse' },
    { key: 'vil', label: 'Villette', numeric: true, sort: (q) => q.villette, render: (q) => n(q.villette) },
    { key: 'lav', label: 'Posti di lavoro', numeric: true, sort: (q) => q.posti_di_lavoro, render: (q) => n(q.posti_di_lavoro) },
    {
      key: 'rap',
      label: 'Lavoro / 100 ab.',
      numeric: true,
      sort: (q) => q.lavoro_ogni_100_ab,
      render: (q) => (q.lavoro_ogni_100_ab == null ? '—' : n(q.lavoro_ogni_100_ab)),
      title: 'Posti di lavoro ogni 100 abitanti (solo con almeno 100 abitanti)',
    },
    { key: 'imp', label: 'Imprese', numeric: true, sort: (q) => q.imprese, render: (q) => n(q.imprese) },
    { key: 'neg', label: 'Esercizi comm.', numeric: true, sort: (q) => q.esercizi_commerciali, render: (q) => n(q.esercizi_commerciali) },
    { key: 'lib', label: 'Posti liberi', numeric: true, sort: (q) => q.posti_liberi, render: (q) => n(q.posti_liberi) },
    { key: 'verde', label: 'Verde e sport', numeric: true, sort: (q) => q.verde_m2, render: (q) => (q.verde_m2 ? hectares(q.verde_m2) : '—') },
    { key: 'far', label: 'Farmacia', numeric: true, sort: (q) => q.farmacia_m, render: (q) => metres(q.farmacia_m), title: 'Distanza mediana dalle case alla farmacia più vicina' },
    { key: 'ali', label: 'Alimentari', numeric: true, sort: (q) => q.alimentari_m, render: (q) => metres(q.alimentari_m), title: 'Distanza mediana dal supermercato o alimentari più vicino' },
    { key: 'scu', label: 'Scuola', numeric: true, sort: (q) => q.scuola_m, render: (q) => metres(q.scuola_m), title: "Distanza mediana dalla scuola dell'infanzia o primaria più vicina" },
    { key: 'bus', label: 'Fermata', numeric: true, sort: (q) => q.fermata_m, render: (q) => metres(q.fermata_m), title: "Distanza mediana dalla fermata dell'autobus più vicina" },
  ];

  return (
    <Block
      title="Tutti i quartieri"
      note="Cliccare un'intestazione per ordinare. Passando su una riga il quartiere si illumina sulla mappa. Le distanze sono mediane, in linea d'aria dalle case."
    >
      <label className="row stats-filter">
        <input type="checkbox" checked={onlyInhabited} onChange={() => setOnlyInhabited(!onlyInhabited)} />
        <span className="checkbox" aria-hidden="true" />
        <span className="row-label">Solo quartieri abitati</span>
      </label>
      <Table
        rows={rows}
        columns={columns}
        rowKey={(q) => q.nome}
        initialSort="ab"
        onRowHover={(q) => onHoverArea(q ? { type: 'quarter', name: q.nome } : null)}
      />
    </Block>
  );
}

function Services({ stats }: { stats: CityStats }) {
  return (
    <>
      <Block title="Servizi presenti" note="Numero e frequenza ogni 10.000 abitanti.">
        <Table
          rows={stats.servizi}
          rowKey={(s) => s.nome}
          initialSort="num"
          columns={[
            { key: 'nome', label: 'Servizio', sort: (s) => s.nome, render: (s) => s.nome },
            { key: 'num', label: 'Numero', numeric: true, sort: (s) => s.numero, render: (s) => n(s.numero) },
            { key: 'f', label: 'Ogni 10.000 ab.', numeric: true, sort: (s) => s.ogni_10000_ab, render: (s) => dec(s.ogni_10000_ab) },
          ]}
        />
      </Block>
      <Block
        title="Residenti entro 800 m dal servizio"
        note="Circa 10 minuti a piedi, in linea d'aria. Passare sopra una barra per la distanza mediana e le altre soglie."
      >
        <Bars
          max={100}
          rows={stats.accessibilita.map((a) => ({
            key: a.servizio,
            label: a.servizio,
            value: a.entro_800,
            text: pct(a.entro_800),
            detail: `mediana ${metres(a.mediana_m)} · entro 400 m ${pct(a.entro_400)} · entro 1,5 km ${pct(a.entro_1500)}`,
          }))}
        />
      </Block>
      <Block title="Distanze dalle case">
        <Table
          rows={stats.accessibilita}
          rowKey={(a) => a.servizio}
          columns={[
            { key: 's', label: 'Servizio più vicino', render: (a) => a.servizio },
            { key: 'p', label: 'Luoghi', numeric: true, render: (a) => n(a.punti) },
            { key: 'm', label: 'Mediana', numeric: true, render: (a) => metres(a.mediana_m) },
            { key: 'p90', label: '90% entro', numeric: true, render: (a) => metres(a.p90_m) },
            { key: '4', label: '≤ 400 m', numeric: true, render: (a) => pct(a.entro_400) },
            { key: '8', label: '≤ 800 m', numeric: true, render: (a) => pct(a.entro_800) },
            { key: '15', label: '≤ 1,5 km', numeric: true, render: (a) => pct(a.entro_1500) },
          ]}
        />
      </Block>
    </>
  );
}

function Building({ stats }: { stats: CityStats }) {
  const p = stats.panoramica;
  const e = stats.edilizia;
  return (
    <>
      <Tiles
        items={[
          ['Superficie della mappa', `${n(p.superficie_mappa_km2)} km²`, `${dec(p.superficie_lotti_km2)} km² di lotti`],
          ['Superficie lorda costruita', `${dec(p.superficie_lorda_m2 / 1e6, 2)} mln m²`, `${n(p.superficie_lorda_per_abitante_m2)} m² per abitante`],
          ['Impronta degli edifici', `${dec(p.impronta_m2 / 1e6, 2)} km²`, `indice di copertura ${pct(p.indice_copertura)}`],
          ['Indice di utilizzazione', `${dec(p.indice_utilizzazione, 2)} m²/m²`, 'superficie lorda sulla superficie dei lotti'],
          ['Quartieri', n(p.quartieri), `${p.quartieri_campagna} di campagna`],
          ['Lotti', n(p.lotti), `${n(p.lotti_abitati)} abitati`],
        ]}
      />
      <Block title="Superficie lorda per destinazione d'uso" note="Passare sopra una barra per edifici e posti di lavoro.">
        <Bars
          rows={e.usi.map((u) => ({
            key: u.uso,
            label: u.uso === 'villette' ? 'Villette' : USE_LABEL[u.uso],
            value: u.superficie_lorda_m2,
            text: `${n(u.superficie_lorda_m2 / 1000)} mila m²`,
            detail: `${n(u.edifici)} edifici · ${n(u.posti_di_lavoro)} posti di lavoro`,
          }))}
        />
      </Block>
      <Block title="Edifici per numero di piani" note="Le villette hanno tutte 2 piani e sono contate a parte.">
        <Bars
          rows={e.fasce_piani.map((f) => ({
            key: f.fascia,
            label: `${f.fascia} ${f.fascia === '1' ? 'piano' : 'piani'}`,
            value: f.edifici,
            text: n(f.edifici),
            detail: `${n(f.superficie_lorda_m2 / 1000)} mila m²${f.villette ? ` · più ${n(f.villette)} villette` : ''}`,
          }))}
        />
      </Block>
      <Block title="Gli edifici più alti">
        <Table
          rows={e.piu_alti}
          rowKey={(b) => `${b.nome}-${b.quartiere}-${b.piani}-${b.altezza_m}`}
          columns={[
            { key: 'n', label: 'Edificio', render: (b) => b.nome },
            { key: 'q', label: 'Quartiere', render: (b) => b.quartiere },
            { key: 'p', label: 'Piani', numeric: true, render: (b) => n(b.piani) },
            { key: 'h', label: 'Altezza', numeric: true, render: (b) => `${dec(b.altezza_m)} m` },
          ]}
        />
      </Block>
      <Block title="Spazi aperti">
        <Table
          rows={stats.spazi_aperti}
          rowKey={(s) => s.tipo}
          columns={[
            { key: 't', label: 'Tipo', render: (s) => s.tipo },
            { key: 'n', label: 'Numero', numeric: true, render: (s) => n(s.numero) },
            { key: 's', label: 'Superficie', numeric: true, render: (s) => hectares(s.superficie_m2) },
            { key: 'l', label: 'Addetti', numeric: true, render: (s) => n(s.posti_di_lavoro) },
          ]}
        />
      </Block>
    </>
  );
}

function Mobility({ stats }: { stats: CityStats }) {
  const m = stats.mobilita;
  return (
    <>
      <Tiles
        items={[
          ['Linee autobus', n(m.linee.length), `${dec(m.km_linee)} km di percorsi`],
          ['Fermate', n(m.fermate), `una ogni ${n((m.km_linee * 1000) / m.fermate)} m di linea`],
          ['Residenti entro 400 m', pct(m.residenti_entro_400_fermata), "da una fermata dell'autobus"],
          ['Addetti entro 400 m', pct(m.addetti_entro_400_fermata), 'posti di lavoro vicini a una fermata'],
          ['Casa–lavoro', metres(m.distanza_mediana_dal_lavoro_m), 'distanza mediana dal baricentro dei posti di lavoro'],
          ['Oltre 3 km dal lavoro', pct(m.residenti_oltre_3km_dal_lavoro), 'dei residenti'],
          ['Occupati residenti', n(m.occupati_residenti), `stima: ${n(m.tasso_occupati * 100)}% degli abitanti`],
          ['Pendolari in entrata', n(m.pendolari_in_entrata), 'stima: posti di lavoro meno occupati residenti'],
        ]}
      />
      <Block title="Linee degli autobus" note="Lunghezza del percorso; passare sopra una barra per le fermate.">
        <Bars
          rows={m.linee.map((l) => ({
            key: l.sigla,
            label: (
              <span className="stats-quarter">
                <span className="bus-badge" style={{ background: l.colore }} aria-hidden="true">
                  {l.sigla}
                </span>
                {l.nome}
              </span>
            ),
            value: l.km,
            text: `${dec(l.km)} km`,
            detail: `${l.fermate} fermate${l.circolare ? ' · circolare' : ''}`,
          }))}
        />
      </Block>
    </>
  );
}
