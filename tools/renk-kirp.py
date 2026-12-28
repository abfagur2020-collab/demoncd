"""Renk kırpmaları ve OG görselleri üret: python tools/renk-kirp.py <katalog.json> <proje kökü>"""

import json
import os
import sys
from pathlib import Path
from PIL import Image, ImageOps

KIRPMA_EN = 300
KIRPMA_BOY = 400
OG_EN = 1200
OG_BOY = 630
OG_ZEMIN = (239, 240, 238)  # #EFF0EE


def orana_kirp(gorsel, konum='ust'):
    """Görseli 3:4 oranına kırpar: genişse ortadan; darsa konuma göre üst/alt/orta keser."""
    en, boy = gorsel.size
    if en <= 0 or boy <= 0:
        return gorsel
    if en * 4 > boy * 3:
        yeni_en = max(1, min(en, round(boy * 3 / 4)))
        sol = (en - yeni_en) // 2
        return gorsel.crop((sol, 0, sol + yeni_en, boy))
    if en * 4 < boy * 3:
        yeni_boy = max(1, min(boy, round(en * 4 / 3)))
        if konum == 'alt':
            ust = boy - yeni_boy
        elif konum == 'orta':
            ust = (boy - yeni_boy) // 2
        else:
            ust = 0
        return gorsel.crop((0, ust, en, ust + yeni_boy))
    return gorsel


def renk_kirp(gorsel, kutu, konum='ust'):
    """Yüzdelik kutuyu keser, 3:4 oranına getirir ve büyütmeden en çok 300x400 küçültür."""
    en, boy = gorsel.size
    x0, y0, x1, y1 = kutu
    px0 = max(0, min(en, round(en * x0 / 100)))
    py0 = max(0, min(boy, round(boy * y0 / 100)))
    px1 = max(0, min(en, round(en * x1 / 100)))
    py1 = max(0, min(boy, round(boy * y1 / 100)))
    if px1 <= px0 or py1 <= py0:
        return None
    parca = orana_kirp(gorsel.crop((px0, py0, px1, py1)), konum)
    if parca.width > KIRPMA_EN or parca.height > KIRPMA_BOY:
        parca.thumbnail((KIRPMA_EN, KIRPMA_BOY), Image.LANCZOS)
    return parca


def og_hazirla(gorsel):
    """Fotoğrafın tamamını #EFF0EE zeminli 1200x630 tuvale ortalayıp sığdırır."""
    tuval = Image.new('RGB', (OG_EN, OG_BOY), OG_ZEMIN)
    sigdirilmis = ImageOps.contain(gorsel, (OG_EN, OG_BOY), Image.LANCZOS)
    x = (OG_EN - sigdirilmis.width) // 2
    y = (OG_BOY - sigdirilmis.height) // 2
    tuval.paste(sigdirilmis, (x, y))
    return tuval


def main():
    if len(sys.argv) < 3:
        print('Kullanım: python tools/renk-kirp.py <katalog.json> <proje kökü>', file=sys.stderr)
        sys.exit(1)

    katalog_yolu = Path(sys.argv[1])
    kok = Path(sys.argv[2])
    kutu_yolu = kok / 'tools' / 'renk-kutulari.json'
    urun_klasoru = kok / 'public' / 'urun'
    renk_klasoru = urun_klasoru / 'r'
    og_klasoru = urun_klasoru / 'og'
    veri_yolu = kok / 'src' / 'veri' / 'renk-foto.json'

    os.makedirs(renk_klasoru, exist_ok=True)
    os.makedirs(og_klasoru, exist_ok=True)
    os.makedirs(veri_yolu.parent, exist_ok=True)

    with open(katalog_yolu, encoding='utf-8') as f:
        katalog = json.load(f)
    with open(kutu_yolu, encoding='utf-8') as f:
        kutular = json.load(f)

    uretilen = {}
    eksikler = []
    og_sayisi = 0
    renk_sayisi = 0

    for urun in katalog:
        kod = urun['kod']
        foto = urun['foto']
        renkler = urun.get('renkler', [])
        konum = urun.get('konum', 'ust')
        kaynak_yolu = urun_klasoru / f'{foto}.webp'

        if not kaynak_yolu.is_file():
            for renk_id in renkler:
                eksikler.append(f'{kod}/{renk_id}')
            continue

        with Image.open(kaynak_yolu) as acik:
            gorsel = acik.convert('RGB')

        og_gorsel = og_hazirla(gorsel)
        og_gorsel.save(og_klasoru / f'{kod}.jpg', format='JPEG', quality=82, optimize=True)
        og_sayisi += 1

        urun_kutulari = kutular.get(kod, {})
        kod_renkleri = []

        for renk_id in renkler:
            kutu = urun_kutulari.get(renk_id)
            if not kutu or len(kutu) != 4:
                eksikler.append(f'{kod}/{renk_id}')
                continue
            parca = renk_kirp(gorsel, kutu, konum)
            if parca is None:
                eksikler.append(f'{kod}/{renk_id}')
                continue
            hedef = renk_klasoru / f'{kod}--{renk_id}.webp'
            parca.save(hedef, format='WEBP', quality=78, method=6)
            kod_renkleri.append(renk_id)
            renk_sayisi += 1

        if kod_renkleri:
            uretilen[kod] = sorted(kod_renkleri)

    with open(veri_yolu, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(uretilen, f, ensure_ascii=False, indent=2, sort_keys=True)
        f.write('\n')

    print(f'Üretilen: {renk_sayisi} renk kırpması, {og_sayisi} OG görseli')
    if eksikler:
        print('Fotoğrafı olmayan renkler:')
        for eksik in eksikler:
            print(f'  - {eksik}')


if __name__ == '__main__':
    main()
