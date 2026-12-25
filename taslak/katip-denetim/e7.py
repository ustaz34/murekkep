a = m.index("# Dizin'e bölüm başlıklarını"); b = m.index('# Silinecek dosyanın önce üstü')
m = m[:a] + '''# Dizinin dosya olmayan satırları da dosyalar gibi yazılıdır: adı, hangi tür dosyaları açtığı, türü
sabit BAŞLIK = 8, YENİ = 16
Başlıklar = [
    "Senin yazdıkların", 0, OKURUN, BAŞLIK,
    "Kâğıttakiler", 0, KÂĞITTAN, BAŞLIK,
    "Sistemin kaynağı", 0, SİSTEM, BAŞLIK,
    "yeni bir yazı", 0, 0, YENİ]

# Dizin'in satırlarını sıralar, "ad" adlı dosyanınkini döndürür.
iş dizini_diz(ad)
    seçili = 1
    n = 0
    döngü b = Başlıklar .. Başlıklar + 48 adım 16
        Dizin[n] = b
        n += 1
        döngü d = Dosyalar .. Dosyalar + Dosya_sayısı * 16 adım 16
            eğer (d[D_TÜR] & 5) == b[D_BOY]
                eğer aynı(d[D_AD], ad): seçili = n
                Dizin[n] = d
                n += 1
        eğer b == Başlıklar: Dizin[n] = Başlıklar + 48; n += 1
    Dizin_n = n
    dön seçili

iş dizini_çiz(kaydı, seçili, silinen)
    sil()
    Alt = 9999                                              # sığmayan satırlar sayfayı kaydırmasın
    döngü i = 0 .. Dizin_n
        d = Dizin[i]
        tür = d[D_TÜR]
        y = 36 + i * 24 - kaydı
        yazı(Defter, tür == BAŞLIK)                         # KALIN
        eğer i == seçili: harf_bas(11, 6, y)
        konum(28, y + (tür == BAŞLIK) * 4)
        yaz_metin(d[D_AD])
        x = X
        m = "\\L"
        eğer tür < BAŞLIK
            değişti = tür >> 1 & 1
            n = (d[D_BOY] + 99) / 100
            m = TAMPONLAR
            tampona(m); yaz "{n / 10},{n % 10} KB",; tampondan()
            eğer i == silinen
                kutu(26, y + 9, x - 24, 1)
                m = ["silinsin mi?", "aslına dönsün mü?"][değişti]
            eğer tür > 1: harf_bas([8, 152][değişti], 341, y)
        eğer tür != BAŞLIK
            sağa_yasla(m, 332, y)
            ince_nokta(x + 4, Sol - 4, y + 11)
    sayfa_başı("İçindekiler", "Kâtip")

''' + m[b:]
değiş("eğer istek == 8 ve d > 3 ve d[D_TÜR] > 1\n", "eğer istek == 8 ve tür > 1 ve tür < BAŞLIK\n")
değiş("yoksa eğer istek == 10 ve d > 2 ve değil önce\n", "yoksa eğer istek == 10 ve tür != BAŞLIK ve değil önce\n")
değiş("            eğer d > 3: metin_kopyala(ad, d[D_AD])\n            eğer d > 3 ve d[D_BOY]", "            eğer tür != YENİ: metin_kopyala(ad, d[D_AD])\n            eğer d[D_BOY]")
değiş("        d = Dizin[seçili]\n        önce", "        d = Dizin[seçili]\n        tür = d[D_TÜR]\n        önce")
