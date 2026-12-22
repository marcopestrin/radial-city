import { memo, useEffect, useState } from 'react';
import type { SatelliteTile, WorldInfo } from '../../types';
import type { ViewportState } from '../../hooks/useViewport';

/** Le anteprime (tools/anteprime_satellite.py) sono le immagini piene ridotte di questo fattore. */
const PREVIEW_REDUCTION = 4;
/** Pixel per metro delle immagini piene: 1.800 px per 1.500 m (e 1.200 px per 1.000 m nelle fasce sud ed est). */
const FULL_PX_PER_M = 1.2;
const PREVIEW_PX_PER_M = FULL_PX_PER_M / PREVIEW_REDUCTION;
/** L'anteprima ingrandita fino a questo fattore si vede ancora bene; oltre si scarica l'immagine piena. */
const MAX_PREVIEW_UPSCALE = 1.5;
/** Quanta mappa attorno allo schermo si prepara, in frazione dello schermo. */
const MARGIN = 0.15;
/** I riquadri si scelgono quando la vista sta ferma: non quelli attraversati durante uno zoom o un volo. */
const SETTLE_MS = 250;

function previewFile(file: string): string {
  return file.replace(/^(.*\/)?([^/]+)\.\w+$/, (_, dir: string | undefined, name: string) => `${dir ?? ''}anteprima/${name}.webp`);
}

/**
 * I riquadri di cui scaricare l'immagine piena: quelli visibili quando l'anteprima sarebbe troppo sfocata.
 * Un riquadro scaricato resta nell'elenco, così allontanandosi e tornando non si riscarica.
 */
export function useFullTiles(world: WorldInfo, view: ViewportState): ReadonlySet<string> {
  const [full, setFull] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    if (view.scale * (window.devicePixelRatio || 1) <= PREVIEW_PX_PER_M * MAX_PREVIEW_UPSCALE) return;
    const timer = window.setTimeout(() => {
      const marginX = window.innerWidth * MARGIN;
      const marginY = window.innerHeight * MARGIN;
      const x0 = world.x + (-marginX - view.tx) / view.scale;
      const x1 = world.x + (window.innerWidth + marginX - view.tx) / view.scale;
      const y0 = world.y + (-marginY - view.ty) / view.scale;
      const y1 = world.y + (window.innerHeight + marginY - view.ty) / view.scale;
      const visible = world.tiles.filter((t) => t.x < x1 && t.x + t.size > x0 && t.y < y1 && t.y + t.size > y0).map((t) => t.file);
      setFull((current) => (visible.every((file) => current.has(file)) ? current : new Set([...current, ...visible])));
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [world, view]);
  return full;
}

/**
 * L'immagine satellitare: sotto le anteprime leggere di tutti i riquadri, sopra le immagini piene di quelli guardati da vicino.
 * Mentre un'immagine piena si scarica si vede l'anteprima.
 */
function SatelliteLayer({ tiles, full }: { tiles: SatelliteTile[]; full: ReadonlySet<string> }) {
  // un decimo di metro in più evita le sottili righe chiare tra un riquadro e l'altro
  const image = (tile: SatelliteTile, href: string) => (
    <image
      key={href}
      href={`${import.meta.env.BASE_URL}${href}`}
      x={tile.x}
      y={tile.y}
      width={tile.size + 0.1}
      height={tile.size + 0.1}
      preserveAspectRatio="none"
    />
  );
  return (
    <g className="layer-satellite">
      {tiles.map((tile) => image(tile, previewFile(tile.file)))}
      {tiles.filter((tile) => full.has(tile.file)).map((tile) => image(tile, tile.file))}
    </g>
  );
}

export default memo(SatelliteLayer);
