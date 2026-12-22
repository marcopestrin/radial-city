# Le anteprime del satellite: ogni riquadro di public/tiles a 1/4 della risoluzione, in WebP (public/tiles/anteprima/).
#
#   python3 tools/anteprime_satellite.py
#
# La mappa le mostra all'apertura e quando è vista da lontano (circa 1,2 MB in tutto invece di 23 MB); l'immagine piena di un
# riquadro si scarica solo quando lo si guarda abbastanza da vicino (src/components/layers/SatelliteLayer.tsx).
# La lancia anche tools/disegna_satellite.py dopo aver scritto le immagini, così le anteprime restano uguali al satellite.
import json
import os

from PIL import Image

PUBLIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
RIDUZIONE = 4        # deve restare uguale a PREVIEW_REDUCTION in src/components/layers/SatelliteLayer.tsx
QUALITA = 75


def main():
    world = json.load(open(os.path.join(PUBLIC, 'data', 'world.json'), encoding='utf-8'))
    cartella = os.path.join(PUBLIC, 'tiles', 'anteprima')
    os.makedirs(cartella, exist_ok=True)
    totale = 0
    for t in world['tiles']:
        img = Image.open(os.path.join(PUBLIC, t['file'])).convert('RGB')
        piccola = img.resize((img.width // RIDUZIONE, img.height // RIDUZIONE), Image.LANCZOS)
        nome = os.path.join(cartella, os.path.splitext(os.path.basename(t['file']))[0] + '.webp')
        piccola.save(nome, 'WEBP', quality=QUALITA, method=6)
        totale += os.path.getsize(nome)
    print(f'anteprime: {len(world["tiles"])} riquadri, {totale / 1e6:.2f} MB in public/tiles/anteprima/')


if __name__ == '__main__':
    main()
