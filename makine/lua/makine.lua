#!/usr/bin/env lua
-- Mürekkep makinesi, Lua (5.3 ve sonrası) ile. Tarifi belgeler/makine.md dosyasındadır.
--
--     lua makine.lua ham.img                                uçbirimde çalıştırır
--     lua makine.lua ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
--     lua makine.lua --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
--
-- Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
-- (Lua'da adlar yalnızca İngiliz harfleriyle yazılabildiğinden, ç, ğ, ı, ö, ş, ü içermeyen sözcükler seçildi.)

-------------------------------------------------------------------- makine

local BELLEK, SONU = 1 << 23, (1 << 23) - 1

local W, R, deste                       -- bellek, işaretli sözcükler olarak; yazmaçlar; dönüş yığını
local pc, f, toplam, durdu              -- pc bayt değil sözcük sayar; toplam: yürütülen komutlar
local alet                              -- aygıtlar: alet[no](s0, s1, s2)

-- Taşan bitleri atar; geriye işaretli 32 bitlik sayı kalır.
local function sar(v) return (v + 0x80000000 & 0xFFFFFFFF) - 0x80000000 end

-- Bellekten bir parçayı dizgi olarak alır.
local function oku(yer, boy)
  local t = {}
  for i = yer // 4, (yer + boy - 1) // 4 do t[#t + 1] = string.pack("<i4", W[i]) end
  return table.concat(t):sub((yer & 3) + 1, (yer & 3) + boy)
end

-- Bir dizgiyi belleğe koyar.
local function koy(yer, veri)
  if veri == "" then return end
  local son = yer + #veri
  veri = oku(yer & -4, yer & 3) .. veri .. oku(son, -son & 3)
  for i = 0, #veri // 4 - 1 do W[(yer >> 2) + i] = string.unpack("<i4", veri, 4 * i + 1) end
end

-- 4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur.
local function kes(neden)
  durdu = W[1] == 0
  if not durdu then deste, pc, f, R[0] = {}, W[1] & 65535, 0, neden end
end

-- En çok n komut yürütür. Lua koşullara sırayla baktığı için sık geçen komutlar öndedir.
local function ilerle(n)
  local W, R, fmod, sonu = W, R, math.fmod, BELLEK // 4 - 1
  while n > 0 and not durdu do
    n, toplam = n - 1, toplam + 1
    local k = W[pc]
    pc = pc + 1 & sonu
    local a, x, no = f + (k >> 8 & 255), R[f + (k >> 16 & 255)], k & 31
    local y = k & 128 ~= 0 and (k >> 24 & 255 ~ 128) - 128 or R[f + (k >> 24 & 255)]
    if no == 3 then R[a] = sar(x + y)                                   -- TOPLA
    elseif no == 25 then if R[a] == 0 then pc = pc + (k >> 16) & sonu end -- SIFIRSA
    elseif no == 26 then if R[a] ~= 0 then pc = pc + (k >> 16) & sonu end -- DOLUYSA
    elseif no == 15 then R[a] = x == y and 1 or 0                       -- EŞİT
    elseif no == 18 then                                                -- OKU
      local yer = x + y & SONU
      R[a] = W[yer >> 2] >> (yer & 3) * 8 & 255
    elseif no == 22 then R[a] = W[k >> 16 & 65535]                      -- GENELDEN
    elseif no == 23 then W[k >> 16 & 65535] = R[a]                      -- GENELE
    elseif no == 1 then R[a] = sar(k) // 65536                          -- AL
    elseif no == 16 then R[a] = x < y and 1 or 0                        -- KÜÇÜK
    elseif no == 29 then                                                -- DÖN
      R[f] = y
      local son = table.remove(deste)
      if son then pc, f = son[1], son[2] else durdu = true end
    elseif no == 27 or no == 28 then                                    -- ÇAĞIR, ÇAĞIRT
      deste[#deste + 1] = { pc, f }
      pc, f = (no == 27 and k >> 16 or x) & 65535, a
      if #deste > 4096 or f > 65024 then kes(2) end
    elseif no == 9 then R[a] = x & y                                    -- VE
    elseif no == 20 then R[a] = W[(x + 4 * y & SONU) >> 2]              -- OKU4
    elseif no == 24 then pc = pc + (k >> 16) & sonu                     -- GİT
    elseif no == 17 then R[a] = x <= y and 1 or 0                       -- ENÇOK
    elseif no == 5 then R[a] = sar(x * y)                               -- ÇARP
    elseif no == 4 then R[a] = sar(x - y)                               -- ÇIKAR
    elseif no == 10 then R[a] = x | y                                   -- VEYA
    elseif no == 12 then R[a] = sar(x << (y & 31))                      -- SOLA
    elseif no == 21 then W[(x + 4 * y & SONU) >> 2] = R[a]              -- YAZ4
    elseif no == 2 then R[a] = W[pc]; pc = pc + 1 & sonu                -- UZUN
    elseif no == 14 then R[a] = sar((x & 0xFFFFFFFF) >> (y & 31))       -- İNDİR
    elseif no == 11 then R[a] = x ~ y                                   -- AYRI
    elseif no == 19 then                                                -- YAZ
      local yer, sola = x + y & SONU, (x + y & 3) * 8
      W[yer >> 2] = sar(W[yer >> 2] & ~(255 << sola) | (R[a] & 255) << sola)
    elseif no == 13 then R[a] = x // (1 << (y & 31))                    -- SAĞA
    elseif no == 8 then R[a] = sar(x * y >> 16)                         -- KESİR
    elseif no == 6 then R[a] = y == 0 and 0 or sar((x - fmod(x, y)) // y) -- BÖL
    elseif no == 7 then R[a] = y == 0 and 0 or fmod(x, y)               -- KALAN
    elseif no == 30 then                                                -- KOPYALA
      local hedef, kaynak = R[a] & SONU, x & SONU
      koy(hedef, oku(kaynak, math.max(0, math.min(R[f + (k >> 24 & 255)], BELLEK - hedef, BELLEK - kaynak))))
    elseif no == 31 then                                                -- DOLDUR
      local hedef = R[a] & SONU
      koy(hedef, string.char(x & 255):rep(math.min(R[f + (k >> 24 & 255)], BELLEK - hedef)))
    else                                                                -- AYGIT
      local b, sor = f + (k >> 16 & 255), alet[k >> 24 & 255]
      if k >> 24 & 255 == 0 then durdu = true
      else R[a] = sor and sar(sor(x, R[b + 1], R[b + 2]) or 0) or 0 end
    end
  end
end

local function dosya(yol, veri)         -- veri verilirse yazar, verilmezse okur
  local d = io.open(yol, veri and "wb" or "rb")
  if not d then return end
  local okunan = veri and d:write(veri) or d:read("a")
  d:close()
  return okunan
end

local function kur(yol, aletler)
  W, R, deste, pc, f, toplam, durdu, alet = W or {}, R or {}, {}, 0, 0, 0, false, aletler
  for i = 0, BELLEK // 4 - 1 do W[i] = 0 end
  for i = 0, 65535 do R[i] = 0 end
  koy(0, assert(dosya(yol), yol .. " okunamadı"))
end

-------------------------------------------------------------------- aygıtlar

-- Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer.
local function sessiz()
  local kare, saklanan = 0, ""
  local a = {}
  a[1] = function(yer) kare = kare + 1; a.resim = yer & SONU; a.kare = kare; return 20 * kare end
  a[2] = function(soru) return ({ [0] = 20 * kare, 19659, 43200000 + 20 * kare })[soru] end
  a[7] = function(yer, boy)
    boy = math.min(boy, BELLEK - (yer & SONU))
    if boy > 0 then saklanan = oku(yer & SONU, boy); a.kaydet(saklanan) end
  end
  a[8] = function(yer, boy)
    yer = yer & SONU
    local konan = saklanan:sub(1, math.max(0, math.min(boy, BELLEK - yer)))
    koy(yer, konan)
    return #konan
  end
  a[9] = function() return 512 end
  a[10] = function(harf) io.stderr:write(string.char(harf & 255)) end
  a.kaydet = function() end
  a.getir = function(veri) saklanan = veri end
  return a
end

local function resim(yer)               -- 512 satır, satırı 48 bayt
  return oku(yer, math.min(512 * 48, BELLEK - yer)) .. ("\0"):rep(yer + 512 * 48 - BELLEK)
end

-------------------------------------------------------------------- uçbirim

local TUS = { ["\27[D"] = 1, ["\27[C"] = 2, ["\27[A"] = 3, ["\27[B"] = 4, ["\27[15~"] = 5, ["\27[3~"] = 127, ["\127"] = 8, ["\r"] = 10 }
local HARF = { [0x11E] = 0xD0, [0x130] = 0xDD, [0x15E] = 0xDE, [0x11F] = 0xF0, [0x131] = 0xFD, [0x15F] = 0xFE }   -- Windows-1254: Ğ İ Ş ğ ı ş
local BRAILLE = { [0] = { [0] = 1, 8 }, { [0] = 2, 16 }, { [0] = 4, 32 }, { [0] = 64, 128 } }   -- bir harf 2 × 4 noktadır

local function kabuk(komut)
  local d = io.popen(komut)
  local yanit = d:read("a")
  d:close()
  return yanit
end

-- Standart Lua'nın saati saniyeyle sayar; Linux'ta /proc/uptime saniyenin yüzde birini bilir.
local function saniye() return tonumber((dosya("/proc/uptime") or ""):match("^%S+")) or os.time() end

-- Sayfayı uçbirime sığdırıp çizer. kat: 0 bütün sayfa; 1, 2 …: yakından, aşağı doğru.
-- Sayfanın nokta olarak enini, görünen ilk satırını ve soldaki boşluğu döndürür.
local function ciz(r, kat, dikey, yatay, temizle)
  local en = math.max(2, math.min(360, 2 * yatay, kat > 0 and 360 or 4 * dikey * 360 // 512) & -2)
  local boy = 512 * en // 360
  local tepe = math.max(0, math.min((kat - 1) * 2 * dikey, boy - 4 * dikey)) & -4
  local sol, kalan = (yatay - en // 2) // 2, {}
  for u = 0, en - 1 do kalan[u] = 0 end
  local metin = { temizle and "\27[0m\27[2J" or "", "\27[38;2;30;28;26;48;2;244;240;230m" }
  for v0 = tepe, math.min(boy, tepe + 4 * dikey) - 1, 4 do
    local harfler = {}
    for u = 1, en // 2 do harfler[u] = 0x2800 end
    for v = v0, math.min(boy, v0 + 4) - 1 do
      local devir, y1, y2 = 0, v * 360 // en, (v + 1) * 360 // en - 1
      for u = 0, en - 1 do
        -- noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
        local x1, x2, dolu = u * 360 // en, (u + 1) * 360 // en - 1, 0
        for y = y1, y2 do for x = x1, x2 do dolu = dolu + (r:byte(y * 48 + (x >> 3) + 1) >> (x & 7) & 1) end end
        local pay = dolu / ((x2 - x1 + 1) * (y2 - y1 + 1)) + devir + kalan[u]
        if pay >= 0.5 then
          harfler[(u >> 1) + 1] = harfler[(u >> 1) + 1] | BRAILLE[v & 3][u & 1]
          pay = pay - 1
        end
        devir = pay / 2
        kalan[u] = devir
      end
    end
    metin[#metin + 1] = ("\27[%d;%dH"):format((v0 - tepe) // 4 + 1, sol + 1) .. utf8.char(table.unpack(harfler))
  end
  io.write(table.concat(metin)):flush()
  return en, tepe, sol
end

local function terminalde(yol)
  local a, olaylar, damlalar, kat, en, tepe, sol = sessiz(), {}, {}, 0, 2, 0, 0
  local dikey, yatay, eski, eskiler, sira, kapat, kesildi
  local ilk = saniye()

  -- Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
  local function bas(harf)
    for _, o in ipairs { 1 << 24 | harf, 0, 2 << 24 | harf } do olaylar[#olaylar + 1] = o end
  end

  local function dinle()
    local girdi, i = io.read(4096) or "", 1
    while i <= #girdi do
      local t = girdi:match("^\27%[[<%d;]*[%a~]", i) or girdi:match("^" .. utf8.charpattern, i) or girdi:sub(i, i)
      local dugme, x, y, son = t:match("^\27%[<(%d+);(%d+);(%d+)(.)")
      i = i + #t
      if t == "\17" then kapat = true
      elseif t == "\4" then kesildi = true
      elseif t == "\27[6~" then kat = kat + 1
      elseif t == "\27[5~" then kat = math.max(0, kat - 1)
      elseif TUS[t] then bas(TUS[t])
      elseif dugme then                 -- fare: düğme; sütun; satır, sonra bastıysa M, kalktıysa m
        x = math.max(0, math.min(359, ((x - 1 - sol) * 2 + 1) * 360 // en))
        y = math.max(0, math.min(511, ((y - 1) * 4 + 2 + tepe) * 360 // en))
        dugme = tonumber(dugme)
        if dugme < 64 then olaylar[#olaylar + 1] = (son == "m" and 5 or 3 + (dugme >> 5 & 1)) << 24 | x << 12 | y end
      elseif t:find("^\27.") or not utf8.len(t) then                    -- bilinmeyen tuş
      elseif t:find("^[\1-\7\11-\26]") then olaylar[#olaylar + 1] = 7 << 24 | t:byte() + 96
      else
        local kod = utf8.codepoint(t)
        bas(HARF[kod] or kod < 256 and kod or 63)
      end
    end
  end

  local ekran = a[1]
  a[1] = function(yer)
    ekran(yer)
    if a.kare % 30 == 1 then dikey, yatay = kabuk("stty size"):match("(%d+) (%d+)") end
    local r, yeni = resim(a.resim), kat .. " " .. dikey .. " " .. yatay
    if r ~= eski or yeni ~= eskiler then en, tepe, sol = ciz(r, kat, dikey + 0, yatay + 0, yeni ~= eskiler) end
    eski, eskiler = r, yeni
    if sira and saniye() < sira then os.execute("sleep 0.02") end
    sira = saniye() + 0.03
    dinle()
    durdu = kapat or kesildi            -- ilerle hemen bitsin, aşağısı gereğini yapsın
    return a[2](0)
  end
  a[2] = function(soru)
    local isaret, saat, dakika = os.date("%z"):match("(.)(%d%d)(%d%d)")
    local yerel = os.time() + (isaret .. "1") * (saat * 60 + dakika) * 60
    return ({ [0] = (saniye() - ilk) * 1000 // 1 | 0, yerel // 86400, yerel % 86400 * 1000 })[soru]
  end
  a[3] = function() return table.remove(olaylar, 1) end
  a[5] = function(x, y, cap)            -- matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur
    if cap ~= 0 then
      damlalar[#damlalar + 1] = ('<circle cx="%d" cy="%d" r="%g"%s/>\n'):format(x, y, math.abs(cap) / 2, cap < 0 and ' fill="#fff"' or "")
      return
    end
    dosya(yol .. ".dolap-" .. os.time() .. ".svg", ('<svg xmlns="http://www.w3.org/2000/svg" width="%gmm" height="%gmm" viewBox="0 0 %d %d">\n%s</svg>\n')
      :format(x / 100, y / 100, x, y, table.concat(damlalar)))
    damlalar = {}
  end
  a.kaydet = function(veri) dosya(yol .. ".dolap", veri) end
  a.getir(dosya(yol .. ".dolap") or "")

  kur(yol, a)
  local eskisi = kabuk("stty -g")
  os.execute("stty raw -echo min 0 time 0")
  io.stdin:setvbuf("no")
  io.write("\27[?1049h\27[?25l\27[?1002;1006hKâğıttaki kaynak derleniyor…"):flush()
  while not durdu do
    ilerle(100000)
    dinle()
    if kesildi then kes(1) end
    if kapat then break end
    kesildi = false
  end
  io.write("\27[0m\27[?1002;1006l\27[?25h\27[?1049l"):flush()
  os.execute("stty " .. eskisi)
end

-------------------------------------------------------------------- başlangıç

-- n sözcüğün CRC-32'si. Boş bir sayfanın (4096 bayt) CRC'ye etkisi, c'nin her biti için önceden
-- hesaplanır; belleğin çoğu boş olduğundan bu, işi yüz kat kısaltır.
local crc32
do
  local T, temiz = {}, {}
  for i = 0, 255 do
    local c = i
    for _ = 1, 8 do c = c >> 1 ~ (c & 1) * 0xEDB88320 end
    T[i] = c
  end
  for i = 0, 31 do
    local c = 1 << i
    for _ = 1, 4096 do c = T[c & 255] ~ c >> 8 end
    temiz[i] = c
  end
  function crc32(dizi, n)
    local c = 0xFFFFFFFF
    for bas = 0, n - 1, 1024 do
      local dolu, t = 0, 0
      for i = bas, bas + 1023 do dolu = dolu | dizi[i] end
      if dolu == 0 then
        for i = 0, 31 do t = t ~ (c >> i & 1) * temiz[i] end
        c = t
      else
        for i = bas, bas + 1023 do
          c = c ~ dizi[i] & 0xFFFFFFFF
          for _ = 1, 4 do c = T[c & 255] ~ c >> 8 end
        end
      end
    end
    return c ~ 0xFFFFFFFF
  end
end

local function uyum(yol, sinir)
  kur(yol, sessiz())
  ilerle(sinir)
  print(("%s %d %08x %08x %d %d"):format(durdu and "durdu" or "doldu", toplam, crc32(W, BELLEK // 4), crc32(R, 65536), pc * 4, f))
end

local function sessizce(yol, son, cikan)
  local a = sessiz()
  local ekran = a[1]
  a[1] = function(yer) local ms = ekran(yer); durdu = a.kare == son; return ms end
  kur(yol, a)
  while not durdu do ilerle(1 << 30) end
  local r, t = resim(a.resim), { "P4\n360 512\n" }
  for i = 0, #r - 1 do
    local b, ters = r:byte(i + 1), 0    -- PBM'de en soldaki nokta en yüksek bittir
    for j = 0, 7 do ters = ters | (b >> j & 1) << 7 - j end
    if i % 48 < 45 then t[#t + 1] = string.char(ters) end
  end
  dosya(cikan, table.concat(t))
end

if #arg > 2 and arg[1] == "--uyum" then
  for i = 2, #arg - 1, 2 do uyum(arg[i], math.tointeger(arg[i + 1])) end
elseif #arg == 5 and arg[2] == "--kare" and arg[4] == "--cikti" then sessizce(arg[1], math.tointeger(arg[3]), arg[5])
elseif #arg == 1 then terminalde(arg[1])
else io.stderr:write("kullanım: lua makine.lua görüntü.img [--kare N --cikti ekran.pbm]\n") end
