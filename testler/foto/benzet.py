#!/usr/bin/env python3
"""Kâğıda basılmış bir yaprağın telefonla çekilmiş fotoğrafını benzetir.

    benzet.py baski.json foto.jpg --on-ayar olagan --tohum 7 --hasar kahve,yirtik
    benzet.py baski.json fotolar/ --toplu 20 --on-ayar kolay,olagan,zor --tohum 1
    benzet.py baski.json ekran.jpg --on-ayar ekran --ayar olcek=3 --ayar ekran=monitor_1440
    benzet.py baski.json vitrin.jpg --vitrin kahve
    benzet.py --liste

Aynı girdi, aynı tohum ve aynı ayarlar her zaman aynı fotoğrafı verir. Ayrıntılar: BENIOKU.md.
"""

import argparse
import ctypes
import dataclasses
import json
import multiprocessing
import os
import sys
import time
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))

from benzetim import baski, ekran, onayar  # noqa: E402
from benzetim.algilayici import jpeg  # noqa: E402
from benzetim.araclar import sadeleştir, üreteç  # noqa: E402
from benzetim.hasar import HASARLAR  # noqa: E402
from benzetim.kamera import TELEFONLAR  # noqa: E402
from benzetim.sahne import çek  # noqa: E402
from benzetim.zemin import ZEMİNLER  # noqa: E402

ÖN_AYARLAR = onayar.ADLAR + ("ekran",)
HASAR_ADLARI = tuple(HASARLAR) + ("parmak",)


def bellek_ayarı():
    """Büyük dizilerin her işlemde işletim sistemine geri verilip yeniden istenmesini önler (glibc)."""
    try:
        c = ctypes.CDLL("libc.so.6")
        c.mallopt(-4, 0)                   # M_MMAP_MAX: hepsi yığından
        c.mallopt(-1, 2 ** 31 - 1)         # M_TRIM_THRESHOLD
        c.mallopt(-2, 512 * 2 ** 20)       # M_TOP_PAD
    except (OSError, AttributeError):
        pass


# ---------------------------------------------------------------- komut satırından ayar

def _dönüştür(yazı, eski):
    """Komut satırındaki değeri, ayardaki eski değerin türüne çevirir."""
    if isinstance(eski, bool):
        return sadeleştir(yazı) in ("1", "evet", "dogru", "true", "var")
    if isinstance(eski, int):
        return int(yazı)
    if isinstance(eski, float):
        return float(yazı)
    if isinstance(eski, tuple):
        return tuple(float(q) for q in yazı.split(","))
    if isinstance(eski, str):
        return yazı
    return json.loads(yazı)


def ayar_ver(ayar, atama):
    """'isik.yukseklik=20' gibi bir atamayı uygular; adlar Türkçe harfli de harfsiz de yazılabilir."""
    yol, eşit, değer = atama.partition("=")
    if not eşit:
        raise SystemExit(f"--ayar ad=değer biçiminde olmalı: {atama}")
    nesne, parçalar = ayar, [sadeleştir(p) for p in yol.split(".")]
    for i, p in enumerate(parçalar):
        alanlar = {sadeleştir(a.name): a.name for a in dataclasses.fields(nesne)}
        if p not in alanlar:
            raise SystemExit(f"bilinmeyen ayar: {yol} (seçenekler: {', '.join(sorted(alanlar))})")
        if i == len(parçalar) - 1:
            setattr(nesne, alanlar[p], _dönüştür(değer, getattr(nesne, alanlar[p])))
        else:
            nesne = getattr(nesne, alanlar[p])


def hasar_listesi(yazı, var):
    """'kahve,yirtik:1.5' -> [("kahve", 1.0), ("yirtik", 1.5)]. '+' ile başlarsa ön ayarınkine eklenir."""
    ekle = yazı.startswith("+")
    liste = list(var) if ekle else []
    for parça in yazı.lstrip("+").split(","):
        ad, _, güç = parça.partition(":")
        ad = sadeleştir(ad)
        if ad in ("", "yok"):
            continue
        if ad not in HASAR_ADLARI:
            raise SystemExit(f"bilinmeyen hasar: {ad} (seçenekler: {', '.join(HASAR_ADLARI)})")
        liste.append((ad, float(güç) if güç else 1.0))
    return liste


def ayarla(ad, tohum, s, b=None):
    """Ön ayar + komut satırı seçenekleri. s: argparse sonucu ya da aynı adlı sözlük; b: baskı
    (ekran çekiminde yaprağın kaç kat büyütülebileceği onun boyuna bağlıdır)."""
    ad = sadeleştir(ad)
    if ad not in ÖN_AYARLAR:
        raise SystemExit(f"bilinmeyen ön ayar: {ad} (seçenekler: {', '.join(ÖN_AYARLAR)})")
    if ad == "ekran":
        a = ekran.ekran_ayarı_çek(tohum, b.yapraklar[0] if b and b.yapraklar else None)
    else:
        a = onayar.ayar_çek(ad, tohum)
    if s.get("telefon"):
        if s["telefon"] not in TELEFONLAR:
            raise SystemExit(f"bilinmeyen telefon: {s['telefon']} (seçenekler: {', '.join(TELEFONLAR)})")
        a.telefon = s["telefon"]
        if ad != "ekran" and TELEFONLAR[a.telefon].video:      # video karesi bütün sayfaya yetmez
            a.kadraj = f"yaprak{int(üreteç(tohum, 'kadraj').integers(0, 4))}"
    if s.get("kadraj"):
        k = sadeleştir(s["kadraj"])
        if ad == "ekran":
            a.yaprak = int(k.replace("yaprak", "") or 0)
        else:
            a.kadraj = k
    if s.get("hasar") is not None and ad != "ekran":
        a.hasarlar = hasar_listesi(s["hasar"], a.hasarlar)
    for atama in s.get("ayar") or []:
        ayar_ver(a, atama)
    return a


# ---------------------------------------------------------------- çekim ve kayıt

def çek_ve_yaz(b, ad, tohum, yol, s):
    """Bir fotoğraf çeker, dosyaya yazar, döküm kaydını döndürür."""
    t = time.time()
    a = ayarla(ad, tohum, s, b)
    f = (ekran.ekran_çek if ad == "ekran" else çek)(b, a, tohum, kâhin=not s.get("kahinsiz"))
    yaz(yol, f.rgb, a.isp.kalite, a.isp.renk_altı)
    kayıt = {"dosya": Path(yol).name, "on_ayar": ad, "tohum": tohum, **f.bilgi, "ayar": a.sözlük()}
    kayıt.pop("süre", None)
    return _sade_anahtar(kayıt), time.time() - t


def yaz(yol, rgb, kalite, renk_altı="420"):
    """JPEG olarak yazar. .png, .ppm ve .pgm için de önce JPEG'e sıkıştırılıp geri açılır:
    sıkıştırma izleri fotoğrafın parçasıdır."""
    yol = Path(yol)
    ham = jpeg(rgb, kalite, renk_altı)
    if yol.suffix.lower() in (".jpg", ".jpeg"):
        yol.write_bytes(ham)
        return
    bgr = cv2.imdecode(np.frombuffer(ham, np.uint8), cv2.IMREAD_COLOR)
    if yol.suffix.lower() == ".pgm":
        bgr = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    tamam, b = cv2.imencode(yol.suffix.lower(), bgr)
    if not tamam:
        raise SystemExit(f"yazılamadı: {yol}")
    yol.write_bytes(b.tobytes())


def _sade_anahtar(d):
    """Döküm dosyasının anahtarları her dilden kolay okunsun diye Türkçe harfsiz yazılır."""
    if isinstance(d, dict):
        return {sadeleştir(str(k)): _sade_anahtar(v) for k, v in d.items()}
    if isinstance(d, (list, tuple)):
        return [_sade_anahtar(v) for v in d]
    if isinstance(d, np.generic):
        return d.item()
    return d


def özet(k):
    """Ekrana yazılan tek satırlık özet."""
    yaprak = " ".join(f"{q['no']}:{q['tam']['bit_hatasi']:.4f}{'+' if q['tam']['okunur'] else '-'}" for q in k.get("kahin", []))
    hasar = ",".join(h["hasar"] for h in k["hasarlar"]) or "yok"
    return f"{k['dosya']}  {k['en']}x{k['boy']}  göze {min(y['goze_px'][0] for y in k['yapraklar']) if k['yapraklar'] else 0} px  hasar {hasar}  kâhin {yaprak or 'yok'}"


_baskı = None


def _işçi_kur(yol, iplik):
    global _baskı
    bellek_ayarı()
    cv2.setNumThreads(iplik)
    _baskı = baski.yükle(yol)


def _işçi(iş):
    ad, tohum, yol, s = iş
    return çek_ve_yaz(_baskı, ad, tohum, yol, s)


def toplu(s):
    """N fotoğraf + dokum.json."""
    dizin = Path(s["cikti"])
    dizin.mkdir(parents=True, exist_ok=True)
    adlar = [sadeleştir(a) for a in s["on_ayar"].split(",")]
    işler = []
    for i in range(s["toplu"]):
        ad = adlar[i % len(adlar)]
        tohum = s["tohum"] + i // len(adlar)
        işler.append((ad, tohum, str(dizin / f"{ad}_{tohum:04d}.{s['bicim']}"), s))
    for ad, tohum, _, _ in işler:
        ayarla(ad, tohum, s)                       # yanlış ayar varsa beklemeden söyle
    döküm = {"surum": 1, "baski": Path(s["baski"]).name, "fotograflar": []}
    t = time.time()

    def bitti(kayıt, süre):
        döküm["fotograflar"].append(kayıt)
        (dizin / "dokum.json").write_text(json.dumps(döküm, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"[{len(döküm['fotograflar'])}/{len(işler)}] {özet(kayıt)}  {süre:.1f} s", flush=True)

    if s["is"] > 1:
        with multiprocessing.get_context("spawn").Pool(s["is"], _işçi_kur, (s["baski"], s["iplik"])) as havuz:
            for sonuç in havuz.imap(_işçi, işler):
                bitti(*sonuç)
    else:
        _işçi_kur(s["baski"], s["iplik"])
        for iş in işler:
            bitti(*_işçi(iş))
    if s.get("levha"):
        levha([iş[2] for iş in işler], s["levha"])
    print(f"{len(işler)} fotoğraf, {time.time() - t:.0f} s; döküm: {dizin / 'dokum.json'}")


def levha(yollar, çıktı, sütun=0, göz=360, ara=6):
    """Fotoğrafları tek resimde yan yana dizer; yatık olanlar dikey çevrilir."""
    sütun = sütun or int(np.ceil(np.sqrt(len(yollar) * 1.8)))
    satır = -(-len(yollar) // sütun)
    boy = göz * 4 // 3
    g = np.full((satır * (boy + ara) - ara, sütun * (göz + ara) - ara, 3), 255, np.uint8)
    for i, yol in enumerate(yollar):
        a = cv2.imdecode(np.fromfile(yol, np.uint8), cv2.IMREAD_COLOR)
        if a.shape[1] > a.shape[0]:
            a = np.rot90(a)
        o = max(göz / a.shape[1], boy / a.shape[0])
        a = cv2.resize(a, (round(a.shape[1] * o), round(a.shape[0] * o)), interpolation=cv2.INTER_AREA)
        y, x = (a.shape[0] - boy) // 2, (a.shape[1] - göz) // 2
        r, c = divmod(i, sütun)
        g[r * (boy + ara):r * (boy + ara) + boy, c * (göz + ara):c * (göz + ara) + göz] = a[y:y + boy, x:x + göz]
    Path(çıktı).write_bytes(jpeg(g[..., ::-1], 90, "444"))


def liste():
    from benzetim import vitrin
    print("ön ayarlar  :", ", ".join(ÖN_AYARLAR))
    print("hasarlar    :", ", ".join(HASAR_ADLARI))
    print("telefonlar  :", ", ".join(f"{k} ({v.en}x{v.boy}{', video' if v.video else ''})" for k, v in TELEFONLAR.items()))
    print("ekranlar    :", ", ".join(ekran.EKRANLAR))
    print("zeminler    :", ", ".join(ZEMİNLER))
    print("vitrinler   :", ", ".join(vitrin.VİTRİNLER))
    print("ayarlar     :")

    def yazdır(nesne, ön):
        for a in dataclasses.fields(nesne):
            d = getattr(nesne, a.name)
            if dataclasses.is_dataclass(d):
                yazdır(d, ön + sadeleştir(a.name) + ".")
            else:
                print(f"  {ön + sadeleştir(a.name)} = {d}")
    from benzetim.sahne import Ayar
    yazdır(Ayar(), "")
    print("ekran ayarları:")
    yazdır(ekran.EkranAyarı(), "")


def ana(arg=None):
    ç = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ç.add_argument("baski", nargs="?", help="baskı dosyası (.json ya da ikili .baski)")
    ç.add_argument("cikti", nargs="?", help="fotoğraf (.jpg, .png, .ppm, .pgm); --toplu ile dizin")
    ç.add_argument("--on-ayar", default="olagan", help="kolay, olagan, zor, acimasiz, ekran; --toplu ile virgüllü liste")
    ç.add_argument("--tohum", type=int, default=1)
    ç.add_argument("--hasar", help="kahve,yirtik:1.5 gibi; 'yok' hepsini kaldırır, '+' ile başlarsa ön ayarınkine eklenir")
    ç.add_argument("--telefon", help="8mp, 12mp, 12mp_buyuk, 24mp, 1080p, 4k")
    ç.add_argument("--kadraj", help="sayfa ya da yaprak0..yaprak3")
    ç.add_argument("--ayar", action="append", metavar="AD=DEĞER", help="tek bir ayarı değiştirir: isik.yukseklik=20 (yinelenebilir)")
    ç.add_argument("--bilgi", metavar="DOSYA", help="tek fotoğrafta: gerçek yerleri ve ayarları JSON olarak yazar")
    ç.add_argument("--toplu", type=int, metavar="N", help="N fotoğraf ve dokum.json üretir")
    ç.add_argument("--bicim", default="jpg", choices=("jpg", "png", "ppm", "pgm"), help="--toplu ile dosya biçimi")
    ç.add_argument("--levha", metavar="RESİM", help="--toplu ile bütün fotoğrafları tek resimde yan yana dizer")
    ç.add_argument("--is", type=int, default=1, help="--toplu ile koşut süreç sayısı")
    ç.add_argument("--iplik", type=int, default=2, help="süreç başına iplik")
    ç.add_argument("--kahinsiz", action="store_true", help="okunabilirlik ölçümünü atla (biraz daha hızlı)")
    ç.add_argument("--vitrin", metavar="AD", help="gösterişli tanıtım fotoğrafı (bkz. --liste)")
    ç.add_argument("--vitrin-en", type=int, default=2016, metavar="PİKSEL", help="vitrin görüntüsünün eni")
    ç.add_argument("--kalite", type=int, default=90, help="vitrin görüntüsünün JPEG kalitesi")
    ç.add_argument("--telefon-ekrani", metavar="RESİM", help="--vitrin telefon: telefonun ekranında görünecek resim")
    ç.add_argument("--liste", action="store_true", help="bütün seçenekleri yazar")
    s = vars(ç.parse_args(arg))
    if s["liste"]:
        return liste()
    if not s["baski"] or not s["cikti"]:
        ç.error("baskı dosyası ve çıktı gerekli")
    bellek_ayarı()
    if s["vitrin"]:
        from benzetim import vitrin
        cv2.setNumThreads(s["iplik"])
        return vitrin.ana(baski.yükle(s["baski"]), s)
    if s["toplu"]:
        return toplu(s)
    _işçi_kur(s["baski"], s["iplik"])
    kayıt, süre = çek_ve_yaz(_baskı, sadeleştir(s["on_ayar"]), s["tohum"], s["cikti"], s)
    if s["bilgi"]:
        Path(s["bilgi"]).write_text(json.dumps(kayıt, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{özet(kayıt)}  {süre:.1f} s")


if __name__ == "__main__":
    ana()
