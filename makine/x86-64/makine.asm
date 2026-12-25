; Mürekkep makinesi, x86-64 çevirici diliyle (Linux). Tarifi belgeler/makine.md dosyasındadır.
; Kitaplığa dayanmaz: dosyaya, saate, uçbirime çekirdek çağrılarıyla ulaşır.
;
;     nasm -f elf64 makine.asm && ld -s -z noseparate-code -o makine makine.o
;     ./makine ham.img                                uçbirimde çalıştırır
;     ./makine ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
;     ./makine --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
;
; Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
; (Ötekilerden iki eksiği var: saati UTC'dir, matbaanın damlalarını SVG'ye çevirmez.)

bits 64
default abs                     ; bütün adresler 32 bite sığar

BELLEK  equ 1 << 23
SONU    equ BELLEK - 1
EKRAN   equ 512 * 48

section .bss
align 4096
M           resb BELLEK
            resb EKRAN          ; belleğin sonunu aşan bir resmin satırları boş görünsün
R           resd 65536          ; yazmaçlar
yığın       resd 2 * 4100       ; (pc, r[0]'ın yeri) çiftleri
crc_tablosu resd 256
olaylar     resd 256            ; halka biçiminde kuyruk
olay_baş    resb 1
olay_son    resb 1
durdu       resb 1
canlı       resb 1              ; gerçek saatle, okurla mı çalışıyor
kes         resb 1
kapat       resb 1
alignb 8
sınır       resq 1
değer       resq 1              ; sıradaki komut satırı değeri
açılış      resq 1
sıradaki    resq 1              ; bir sonraki karenin vakti
zaman       resq 2
kare        resd 1
son_kare    resd 1
resim       resd 1              ; ekranda duran resmin adresi
bakış       resd 1              ; 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
eski_bakış  resd 1
boyut       resw 4              ; uçbirimin satırı, sütunu
eski_boyut  resd 1
boy         resd 1
üst         resd 1
sol         resd 1
eski_uç     resb 64             ; uçbirimin ilk ayarları
ham_uç      resb 64
alignb 8
artık       resq 360
dilim       resw 516            ; dilim[u] = u · 360 / en
harfler     resb 180
eski        resb EKRAN
girdi       resb 1024
dolap       resb 4096           ; SAKLA'nın dosyasının adı
saklanan_n  resd 1
saklanan    resb BELLEK
çıktı       resb 1 << 18

section .data
align 8
en          dd 2                ; sayfanın uçbirimdeki eni, nokta
komutlar    dq aygıt, al_, uzun, topla, çıkar, çarp, böl, kalan
            dq kesir, ve_, veya_, ayrı, sola, sağa, indir, eşit
            dq küçük, ençok, oku, yaz, oku4, yaz4, genelden, genele
            dq git, sıfırsa, doluysa, çağır, çağırt, dön, kopyala, doldur
aygıtlar    dq yok, ekran, saat, olay, yok, yok, yok, sakla, getir, klavye, günlük
yarım       dq 0.5
bir         dq 1.0
kare_süresi dq 33
uyku        dq 0, 0
oklar       db 3, 4, 2, 1                               ; A B C D: yukarı aşağı sağ sol
braille     db 1, 8, 2, 16, 4, 32, 64, 128              ; bir harf 2 × 4 noktadır
türkçe      dw 0x11e, 0xd0, 0x130, 0xdd, 0x15e, 0xde, 0x11f, 0xf0, 0x131, 0xfd, 0x15f, 0xfe, 0
basamaklar  db "0123456789abcdef"
dolap_eki   db ".dolap", 0
pbm_başı    db "P4", 10, "360 512", 10
kâğıt       db 27, "[38;2;30;28;26;48;2;244;240;230m"
silgi       db 27, "[0m", 27, "[2J"
aç_dizisi   db 27, "[?1049h", 27, "[?25l", 27, "[?1002;1006h"
kapa_dizisi db 27, "[0m", 27, "[?1002;1006l", 27, "[?25h", 27, "[?1049l"
kullanış    db "kullanım: makine görüntü.img [--kare N --cikti ekran.pbm]", 10
son:

; çekirdek no, değer, değer, değer — rcx ile r11'i bozar
%macro çekirdek 1-4
    %if %0 > 3
        mov edx, %4
    %endif
    %if %0 > 2
        mov esi, %3
    %endif
    %if %0 > 1
        mov edi, %2
    %endif
    mov eax, %1
    syscall
%endmacro
%define ÇOKU 0
%define ÇYAZ 1
%define ÇAÇ 2
%define ÇKAPAT 3
%define ÇAYARLA 16
%define ÇUYU 35
%define ÇÇIK 60
%define ÇSAAT 228

; [rdi]'ye sabit bir metin ekler
%macro ekle 2
    mov esi, %1
    mov ecx, %2 - %1
    rep movsb
%endmacro

section .text
global _start

; ---------------------------------------------------------------- makine
;
; r12: pc    r13: r[0]'ın bellekteki yeri    r14: kalan komut sayısı    r15: dönüş yığınının ucu
; Bir komuta gelindiğinde: ebx komutun kendisi, edi r[a]'nın yeri, eax = x, ecx = y.

koy:                                    ; r[a] = eax
    mov [rdi], eax
yürüt:                                  ; en çok r14 komut yürütür; kalanını r14'te bırakır
    dec r14
    js .doldu
    mov ebx, [M + r12]
    add r12d, 4
    and r12d, SONU
    movzx edx, bh
    lea edi, [r13 + rdx * 4]
    mov edx, ebx
    shr edx, 16
    movzx eax, dl
    movzx ecx, dh
    mov eax, [r13 + rax * 4]
    mov ecx, [r13 + rcx * 4]
    test bl, bl
    jns .yazmaç
    mov ecx, ebx                        ; sayı işareti: y, c'nin kendisi
    sar ecx, 24
.yazmaç:
    mov edx, ebx
    and edx, 31
    jmp [komutlar + rdx * 8]
.doldu:
    inc r14
    ret

al_:
    sar ebx, 16
    mov eax, ebx
    jmp koy
uzun:
    mov eax, [M + r12]
    add r12d, 4
    and r12d, SONU
    jmp koy
topla:
    add eax, ecx
    jmp koy
çıkar:
    sub eax, ecx
    jmp koy
çarp:
    imul eax, ecx
    jmp koy
böl:
    call bölme
    jmp koy
kalan:
    call bölme
    mov eax, edx
    jmp koy
bölme:                                  ; eax = x / y, edx = kalan; y = 0 ise ikisi de 0
    xor edx, edx
    movsxd rcx, ecx
    test rcx, rcx
    jz .sıfır
    cdqe                                ; 64 bitte −2³¹ / −1 taşmaz
    cqo
    idiv rcx
    ret
.sıfır:
    xor eax, eax
    ret
kesir:
    imul ecx                            ; edx:eax = x · y
    shrd eax, edx, 16
    jmp koy
ve_:
    and eax, ecx
    jmp koy
veya_:
    or eax, ecx
    jmp koy
ayrı:
    xor eax, ecx
    jmp koy
sola:
    shl eax, cl
    jmp koy
sağa:
    sar eax, cl
    jmp koy
indir:
    shr eax, cl
    jmp koy
eşit:
    cmp eax, ecx
    sete al
    jmp bire
küçük:
    cmp eax, ecx
    setl al
    jmp bire
ençok:
    cmp eax, ecx
    setle al
bire:
    movzx eax, al
    jmp koy
oku:
    add eax, ecx
    and eax, SONU
    movzx eax, byte [M + rax]
    jmp koy
yaz:
    add eax, ecx
    and eax, SONU
    mov cl, [rdi]
    mov [M + rax], cl
    jmp yürüt
oku4:
    lea eax, [rax + rcx * 4]
    and eax, SONU - 3
    mov eax, [M + rax]
    jmp koy
yaz4:
    lea eax, [rax + rcx * 4]
    and eax, SONU - 3
    mov ecx, [rdi]
    mov [M + rax], ecx
    jmp yürüt
genelden:
    shr ebx, 16
    mov eax, [M + rbx * 4]
    jmp koy
genele:
    shr ebx, 16
    mov eax, [rdi]
    mov [M + rbx * 4], eax
    jmp yürüt
doluysa:
    cmp dword [rdi], 0
    jne git
    jmp yürüt
sıfırsa:
    cmp dword [rdi], 0
    jne yürüt
git:
    sar ebx, 16
    lea r12d, [r12 + rbx * 4]
    and r12d, SONU
    jmp yürüt
çağırt:
    movzx ebx, ax
    jmp gir
çağır:
    shr ebx, 16
gir:
    mov [r15], r12d
    mov [r15 + 4], r13d
    add r15, 8
    lea r12d, [rbx * 4]
    mov r13d, edi
    cmp r15, yığın + 4096 * 8
    ja .taştı
    cmp r13, R + 65024 * 4
    jbe yürüt
.taştı:
    mov eax, 2
kesme:                                  ; eax: neden. yürüt'ün öteki kapısıdır, dışarıdan da çağrılır
    movzx ecx, word [M + 4]
    cmp dword [M + 4], 0
    je dur
    lea r12d, [rcx * 4]
    mov r13d, R
    mov r15d, yığın
    mov [R], eax
    jmp yürüt
dön:
    mov [r13], ecx
    cmp r15, yığın
    je dur
    sub r15, 8
    mov r12d, [r15]
    mov r13d, [r15 + 4]
    jmp yürüt
dur:
    mov byte [durdu], 1
    ret

kopyala:
    mov esi, eax
    and esi, SONU
    call boylar
    lea rsi, [M + rsi]
    cmp rsi, rdi
    jae .taşı
    lea rsi, [rsi + rcx - 1]            ; hedef ilerideyse sondan başa
    lea rdi, [rdi + rcx - 1]
    std
.taşı:
    rep movsb
    cld
    jmp yürüt
doldur:
    xor esi, esi
    call boylar
    rep stosb
    jmp yürüt

; r[c] uzunluğunu, esi ile r[a] adreslerinden belleğin sonuna kalanla sınırlayıp ecx'e koyar; rdi: hedef
boylar:
    shr ebx, 24
    mov ecx, [r13 + rbx * 4]
    mov edi, [rdi]
    and edi, SONU
    mov edx, BELLEK
    sub edx, edi
    cmp ecx, edx
    cmovg ecx, edx
    mov edx, BELLEK
    sub edx, esi
    cmp ecx, edx
    cmovg ecx, edx
    xor edx, edx
    test ecx, ecx
    cmovs ecx, edx
    lea rdi, [M + rdi]
    ret

; ---------------------------------------------------------------- aygıtlar
;
; Aygıta gelindiğinde: eax = s₀, edx = s₀ adres olarak, ecx = s₁ uzunluk olarak. Yanıt eax'tedir.

aygıt:
    mov esi, ebx
    shr ebx, 24
    jz dur
    push rdi
    shr esi, 16
    and esi, 255
    mov ecx, [r13 + rsi * 4 + 4]
    mov edx, eax
    and edx, SONU
    mov esi, BELLEK
    sub esi, edx
    cmp ecx, esi
    cmovg ecx, esi
    xor esi, esi
    test ecx, ecx
    cmovs ecx, esi
    cmp ebx, 10
    cmova ebx, esi                      ; bilinmeyen aygıt
    call [aygıtlar + rbx * 8]
    pop rdi
    jmp koy

yok:
    xor eax, eax
    ret
klavye:
    mov eax, 512
    ret
günlük:
    mov [girdi], al
    çekirdek ÇYAZ, 2, girdi, 1
    jmp yok

ekran:
    mov [resim], edx
    inc dword [kare]
    cmp byte [canlı], 0
    jne .canlı
    mov eax, [kare]
    cmp eax, [son_kare]
    sete [durdu]
    jne .sürsün
    xor r14d, r14d
.sürsün:
    xor eax, eax
    jmp saat
.canlı:
    call göster
    call tuşlara_bak
    mov al, [kes]
    or al, [kapat]
    jz .sürsün
    xor r14d, r14d                      ; yürüt hemen bitsin, "uçbirimde" gereğini yapsın
    jmp .sürsün

saat:
    cmp eax, 2
    ja yok
    cmp byte [canlı], 0
    jne .gerçek
    mov edx, eax                        ; ekransız çalışırken her kare 20 milisaniye sürer
    imul eax, [kare], 20
    cmp edx, 1
    jb .son
    lea eax, [rax + 43200000]
    ja .son
    mov eax, 19659
.son:
    ret
.gerçek:
    test eax, eax
    jz milisaniye
    push rax
    çekirdek ÇSAAT, 0, zaman
    mov rax, [zaman]
    xor edx, edx
    mov ecx, 86400
    div rcx                             ; eax: gün, edx: gün içindeki saniye
    pop rcx
    cmp ecx, 1
    je .son
    imul ecx, edx, 1000
    mov eax, [zaman + 8]
    xor edx, edx
    mov esi, 1000000
    div esi
    add eax, ecx
    ret

milisaniye:                             ; açılıştan beri geçen süre
    çekirdek ÇSAAT, 1, zaman
    mov rax, [zaman + 8]
    xor edx, edx
    mov ecx, 1000000
    div rcx
    imul rcx, [zaman], 1000
    add rax, rcx
    sub rax, [açılış]
    ret

olay:
    movzx ecx, byte [olay_baş]
    cmp cl, [olay_son]
    je yok
    mov eax, [olaylar + rcx * 4]
    inc byte [olay_baş]
    ret
olay_koy:
    movzx ecx, byte [olay_son]
    mov [olaylar + rcx * 4], eax
    inc byte [olay_son]
    ret

sakla:
    test ecx, ecx
    jz yok
    mov [saklanan_n], ecx
    lea rsi, [M + rdx]
    mov edi, saklanan
    rep movsb
    cmp byte [canlı], 0
    je yok
    mov edi, dolap
    call dosya_aç_yazmaya
    mov edi, eax
    mov esi, saklanan
    mov edx, [saklanan_n]
    call dosyaya_yaz
    jmp yok
getir:
    cmp ecx, [saklanan_n]
    cmova ecx, [saklanan_n]
    mov eax, ecx
    mov esi, saklanan
    lea rdi, [M + rdx]
    rep movsb
    ret

; ---------------------------------------------------------------- uçbirim

göster:
    çekirdek ÇAYARLA, 1, 0x5413, boyut  ; TIOCGWINSZ
    mov eax, [boyut]
    xor eax, [eski_boyut]
    mov edx, [bakış]
    xor edx, [eski_bakış]
    or eax, edx                         ; 0 değilse ekran baştan çizilecek
    mov esi, [resim]
    lea rsi, [M + rsi]
    mov edi, eski
    mov ecx, EKRAN / 8
    jnz .çiz
    repe cmpsq
    je .bekle
    mov esi, [resim]
    lea rsi, [M + rsi]
    mov edi, eski
    mov ecx, EKRAN / 8
.çiz:
    rep movsq
    call çiz
.bekle:
    call milisaniye
    mov rcx, [sıradaki]
    sub rcx, rax
    jle .geçti
    imul rcx, rcx, 1000000
    mov [uyku + 8], rcx
    çekirdek ÇUYU, uyku, 0
    call milisaniye
.geçti:
    add rax, [kare_süresi]
    mov [sıradaki], rax
    ret

; "eski"deki sayfayı uçbirime sığdırıp çizer; eax 0 değilse önce ekranı siler.
çiz:
    push r12
    push r13
    push r14
    push r15
    mov edi, çıktı
    test eax, eax
    jz .silme
    ekle silgi, aç_dizisi
.silme:
    ekle kâğıt, silgi
    movzx r14d, word [boyut]            ; satır
    movzx r15d, word [boyut + 2]        ; sütun
    mov eax, [boyut]
    mov [eski_boyut], eax
    mov ecx, [bakış]
    mov [eski_bakış], ecx
    imul eax, r14d, 4 * 360             ; en = min(360, 2 · sütun, bütün sayfaysa 4 · satır · 360 / 512)
    shr eax, 9
    mov esi, 360
    test ecx, ecx
    cmovnz eax, esi
    lea edx, [r15 + r15]
    cmp eax, edx
    cmova eax, edx
    cmp eax, esi
    cmova eax, esi
    and eax, -2
    jnz .en_belli
    mov al, 2
.en_belli:
    mov [en], eax
    mov r13d, eax
    shl eax, 9                          ; boy = 512 · en / 360
    xor edx, edx
    div esi
    mov [boy], eax
    dec ecx                             ; üst = en çok boy − 4 · satır, en az 0
    imul ecx, r14d
    add ecx, ecx
    lea edx, [r14 * 4]
    sub eax, edx
    cmp ecx, eax
    cmovg ecx, eax
    xor eax, eax
    test ecx, ecx
    cmovs ecx, eax
    and ecx, -4
    mov [üst], ecx
    mov r12d, ecx                       ; r12: v
    lea r14d, [rcx + rdx]               ; r14: çizilecek son satır
    cmp r14d, [boy]
    cmova r14d, [boy]
    mov eax, r13d
    shr eax, 1
    sub r15d, eax
    shr r15d, 1
    mov [sol], r15d

    xor ecx, ecx                        ; dilim[u] = u · 360 / en; artıklar 0
.dilimle:
    imul eax, ecx, 360
    xor edx, edx
    div r13d
    mov [dilim + rcx * 2], ax
    inc ecx
    cmp ecx, 514
    jb .dilimle
    push rdi
    mov edi, artık
    mov ecx, 360
    xor eax, eax
    rep stosq
    pop rdi

.satır:
    cmp r12d, r14d
    jae .bitti
    push rdi
    mov edi, harfler
    mov ecx, 180
    xor eax, eax
    rep stosb
    pop rdi
.nokta_satırı:
    movzx r9d, word [dilim + r12 * 2]   ; bu satıra düşen kaynak satırları: r9 … r10
    movzx r10d, word [dilim + r12 * 2 + 2]
    xorpd xmm1, xmm1                    ; sağa devredilen artık
    xor r8d, r8d                        ; r8: u
.nokta:
    ; noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
    movzx r11d, word [dilim + r8 * 2]
    movzx ebx, word [dilim + r8 * 2 + 2]
    xor eax, eax                        ; dolu nokta sayısı
    mov edx, r9d
.kaynak_satırı:
    imul esi, edx, 48
    add esi, eski
    mov ecx, r11d
.kaynak_noktası:
    bt [rsi], ecx                       ; ekranın en soldaki noktası baytın en düşük bitidir
    adc eax, 0
    inc ecx
    cmp ecx, ebx
    jb .kaynak_noktası
    inc edx
    cmp edx, r10d
    jb .kaynak_satırı
    cvtsi2sd xmm0, eax
    sub ebx, r11d
    mov eax, r10d
    sub eax, r9d
    imul eax, ebx
    cvtsi2sd xmm2, eax
    divsd xmm0, xmm2
    addsd xmm0, xmm1
    addsd xmm0, [artık + r8 * 8]
    comisd xmm0, [yarım]
    jb .boş
    subsd xmm0, [bir]
    mov eax, r12d
    and eax, 3
    mov ecx, r8d
    and ecx, 1
    mov al, [braille + rax * 2 + rcx]
    mov ecx, r8d
    shr ecx, 1
    or [harfler + rcx], al
.boş:
    mulsd xmm0, [yarım]
    movsd [artık + r8 * 8], xmm0
    movapd xmm1, xmm0
    inc r8d
    cmp r8d, r13d
    jb .nokta
    inc r12d
    cmp r12d, [boy]
    jae .harf_satırı
    test r12d, 3
    jnz .nokta_satırı
.harf_satırı:
    lea eax, [r12 - 1]                  ; satırın başına git
    sub eax, [üst]
    shr eax, 2
    inc eax
    mov edx, [sol]
    inc edx
    mov word [rdi], 27 | '[' << 8
    add rdi, 2
    push rdx
    call sayı_yaz
    pop rax
    mov byte [rdi], ';'
    inc rdi
    call sayı_yaz
    mov al, 'H'
    stosb
    xor ecx, ecx
.harf:
    movzx edx, byte [harfler + rcx]     ; U+2800 + edx, UTF-8 olarak
    mov al, 0xe2
    stosb
    mov eax, edx
    shr eax, 6
    or al, 0xa0
    stosb
    mov eax, edx
    and al, 63
    or al, 0x80
    stosb
    inc ecx
    lea eax, [rcx + rcx]
    cmp eax, r13d
    jb .harf
    jmp .satır
.bitti:
    call çıktıyı_yolla
    pop r15
    pop r14
    pop r13
    pop r12
    ret

çıktıyı_yolla:                          ; çıktı … rdi
    mov esi, çıktı
    mov edx, edi
    sub edx, esi
    mov edi, 1
yolla:
    mov eax, ÇYAZ
    syscall
    ret

tuşlara_bak:
    çekirdek ÇOKU, 0, girdi, 1000
    test eax, eax
    jle .son
    mov byte [girdi + rax], 0
    mov esi, girdi
.harf:
    xor eax, eax
    lodsb
    cmp al, 27
    je .kaçış
    jb .denetim
    cmp al, 127
    je .sil
    cmp al, 0xc0
    jb .bas
    cmp al, 0xe0
    jae .soru
    and eax, 31                         ; iki baytlık UTF-8
    shl eax, 6
    mov cl, [rsi]
    inc rsi
    and ecx, 63
    or eax, ecx
    mov edx, türkçe                     ; Windows-1254: altı harf dışında ilk 256 kod aynıdır
.ara:
    movzx ecx, word [rdx]
    add rdx, 4
    test ecx, ecx
    jz .bulunmadı
    cmp eax, ecx
    jne .ara
    movzx eax, word [rdx - 2]
.bulunmadı:
    cmp eax, 255
    jbe .bas
.soru:
    mov eax, '?'
.artçılar:                              ; karşılığı olmayan harfin kalan baytlarını geç
    mov cl, [rsi]
    and cl, 0xc0
    cmp cl, 0x80
    jne .bas
    inc rsi
    jmp .artçılar
.sil:
    mov eax, 8
.bas:                                   ; uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır
    or eax, 1 << 24
    push rax
    call olay_koy
    xor eax, eax
    call olay_koy
    pop rax
    add eax, 1 << 24
.olay:
    call olay_koy
    jmp .harf
.denetim:
    test al, al
    jz .son
    cmp al, 'Q' - 64
    je .kapa
    cmp al, 'D' - 64
    je .kes
    cmp al, 13
    je .satır_sonu
    cmp al, 8
    jb .harfli
    cmp al, 10
    jbe .bas
.harfli:
    add eax, 7 << 24 | 96               ; Ctrl ile birlikte harf
    jmp .olay
.satır_sonu:
    mov eax, 10
    jmp .bas
.kapa:
    mov [kapat], al
    jmp .harf
.kes:
    mov [kes], al
    jmp .harf
.kaçış:
    cmp byte [rsi], '['
    jne .bas                            ; çıkış tuşu
    inc rsi
    cmp byte [rsi], '<'
    je .fare
    call sayı_oku                       ; ESC [ sayı ~   ya da   ESC [ harf
    mov ecx, eax
    xor eax, eax
    lodsb
    cmp al, '~'
    je .numaralı
    test ecx, ecx
    jnz .geç                            ; bilinmeyen dizi
    lea edx, [rax - 'A']
    cmp edx, 3
    ja .geç
    mov al, [oklar + rdx]
    jmp .bas
.geç:
    cmp al, '@'                         ; dizi bir harfle biter
    jae .harf
    test al, al
    jz .son
    lodsb
    jmp .geç
.numaralı:
    mov eax, 5
    cmp ecx, 15                         ; F5: çalıştır
    je .bas
    mov eax, 127
    cmp ecx, 3
    je .bas
    cmp ecx, 6
    jne .geri_mi
    inc dword [bakış]
.geri_mi:
    cmp ecx, 5
    jne .harf
    sub dword [bakış], 1
    adc dword [bakış], 0
    jmp .harf
.fare:                                  ; düğme; sütun; satır, sonra bastıysa M, kalktıysa m
    inc rsi
    call sayı_oku
    push rax
    inc rsi
    call sayı_oku
    sub eax, [sol]
    lea eax, [rax * 2 - 1]              ; ((sütun − 1 − sol) · 2 + 1) · 360 / en
    mov ecx, 359
    call sayfaya
    mov r8d, eax
    inc rsi
    call sayı_oku
    lea eax, [rax * 4 - 2]              ; ((satır − 1) · 4 + 2 + üst) · 360 / en
    add eax, [üst]
    mov ecx, 511
    call sayfaya
    shl r8d, 12
    or r8d, eax
    pop rcx
    lodsb
    cmp cl, 64                          ; tekerlek
    jae .harf
    shr ecx, 5
    lea edx, [rcx + 3]
    mov ecx, 5
    cmp al, 'm'
    cmove edx, ecx
    shl edx, 24
    lea eax, [r8 + rdx]
    jmp .olay
.son:
    ret

sayfaya:                                ; eax · 360 / en, 0 … ecx arasında
    imul eax, eax, 360
    cdq
    idiv dword [en]
    xor edx, edx
    test eax, eax
    cmovs eax, edx
    cmp eax, ecx
    cmovg eax, ecx
    ret

; ---------------------------------------------------------------- sayılar, dosyalar

sayı_oku:                               ; rsi'deki metinden eax'e; rsi'yi ilerletir
    xor eax, eax
.basamak:
    movzx edx, byte [rsi]
    sub edx, '0'
    cmp edx, 9
    ja .son
    lea eax, [rax + rax * 4]
    lea eax, [rdx + rax * 2]
    inc rsi
    jmp .basamak
.son:
    ret

sayı_yaz:                               ; eax'i rdi'ye ondalık yazar
    xor edx, edx
    mov ecx, 10
    div ecx
    push rdx
    test eax, eax
    jz .basamak
    call sayı_yaz
.basamak:
    pop rax
    add al, '0'
    stosb
    ret

onaltılık_yaz:                          ; eax'i rdi'ye 8 basamakla
    mov edx, eax
    mov ecx, 8
.basamak:
    rol edx, 4
    mov eax, edx
    and eax, 15
    mov al, [basamaklar + rax]
    stosb
    loop .basamak
    ret

crc32:                                  ; rsi'deki ecx baytın CRC-32'si, eax'te
    or eax, -1
.bayt:
    movzx edx, al
    xor dl, [rsi]
    shr eax, 8
    xor eax, [crc_tablosu + rdx * 4]
    inc rsi
    dec ecx
    jnz .bayt
    not eax
    ret

dosyadan_oku:                           ; adı rdi'de olan dosyayı rsi'ye, en çok BELLEK bayt; boyu eax'te
    push rsi
    xor esi, esi
    mov eax, ÇAÇ
    syscall
    pop rsi
    test eax, eax
    js .son
    mov edi, eax
    xor r8d, r8d
.sürdür:
    mov edx, BELLEK
    sub edx, r8d
    mov eax, ÇOKU
    syscall
    add rsi, rax
    add r8d, eax
    test eax, eax
    jg .sürdür
    mov eax, ÇKAPAT
    syscall
    mov eax, r8d
.son:
    ret

dosya_aç_yazmaya:                       ; adı rdi'de
    mov esi, 0x241                      ; yazmak için, yoksa yarat, varsa boşalt
    mov edx, 0o644
    mov eax, ÇAÇ
    syscall
    ret

dosyaya_yaz:                            ; edi: dosya, rsi: veri, edx: boyu
    call yolla
    mov eax, ÇKAPAT
    syscall
    ret

; ---------------------------------------------------------------- başlangıç

_start:
    mov rbp, rsp                        ; [rbp]: değer sayısı, [rbp + 16]: ilk değer
    xor ecx, ecx
.crc:
    mov eax, ecx
    mov edx, 8
.bit:
    shr eax, 1
    jnc .sıfır
    xor eax, 0xEDB88320
.sıfır:
    dec edx
    jnz .bit
    mov [crc_tablosu + rcx * 4], eax
    inc cl
    jnz .crc
    mov eax, [rbp]
    cmp eax, 2
    jb kullanım
    mov rsi, [rbp + 16]
    cmp dword [rsi], '--uy'
    je uyum
    cmp eax, 2
    je uçbirimde
    cmp eax, 6
    je başsız
kullanım:
    çekirdek ÇYAZ, 2, kullanış, son - kullanış
    çekirdek ÇÇIK, 1

aç:                                     ; adı rdi'de olan görüntüyü sıfırlanmış makineye koyar
    push rdi
    mov edi, M
    xor eax, eax
    mov ecx, (BELLEK + EKRAN + 65536 * 4) / 8
    rep stosq
    mov [kare], eax
    mov [saklanan_n], eax
    mov [durdu], al
    xor r12d, r12d
    mov r13d, R
    mov r15d, yığın
    pop rdi
    mov esi, M
    call dosyadan_oku
    test eax, eax
    js kullanım
    ret

uyum:
    lea rax, [rbp + 24]
    mov [değer], rax
.sonraki:
    mov rax, [değer]
    mov rdi, [rax]
    test rdi, rdi
    jz .bitti
    call aç
    mov rax, [değer]
    add qword [değer], 16
    mov rsi, [rax + 8]
    call sayı_oku
    mov [sınır], rax
    mov r14, rax
    call yürüt
    mov edi, çıktı
    mov rax, "doldu "
    mov rcx, "durdu "
    cmp byte [durdu], 0
    cmovne rax, rcx
    stosq
    sub rdi, 2
    mov eax, [sınır]
    sub eax, r14d
    call sayı_yaz
    mov al, ' '
    stosb
    mov esi, M
    mov ecx, BELLEK
    call crc32
    call onaltılık_yaz
    mov al, ' '
    stosb
    mov esi, R
    mov ecx, 65536 * 4
    call crc32
    call onaltılık_yaz
    mov al, ' '
    stosb
    mov eax, r12d
    call sayı_yaz
    mov al, ' '
    stosb
    mov eax, r13d
    sub eax, R
    shr eax, 2
    call sayı_yaz
    mov al, 10
    stosb
    call çıktıyı_yolla
    jmp .sonraki
.bitti:
    çekirdek ÇÇIK, 0

başsız:                                 ; görüntü --kare N --cikti ekran.pbm
    mov rdi, [rbp + 16]
    call aç
    mov rsi, [rbp + 32]
    call sayı_oku
    mov [son_kare], eax
    mov r14, -1 >> 1
    call yürüt
    mov edi, çıktı
    ekle pbm_başı, kâğıt
    mov esi, [resim]
    lea rsi, [M + rsi]
    mov ebx, 512
.satır:
    mov ecx, 45
.bayt:
    lodsb
    mov dl, 8                           ; PBM'de en soldaki nokta baytın en yüksek bitidir
.bit:
    shr al, 1
    rcl ah, 1
    dec dl
    jnz .bit
    mov al, ah
    stosb
    loop .bayt
    add rsi, 3
    dec ebx
    jnz .satır
    mov ebx, edi
    mov rdi, [rbp + 48]
    call dosya_aç_yazmaya
    mov edi, eax
    mov esi, çıktı
    mov edx, ebx
    sub edx, esi
    call dosyaya_yaz
    çekirdek ÇÇIK, 0

uçbirimde:
    mov rdi, [rbp + 16]
    call aç
    mov rsi, [rbp + 16]                 ; dolabın adı: görüntününki + .dolap
    mov edi, dolap
.ad:
    lodsb
    stosb
    test al, al
    jnz .ad
    dec rdi
    ekle dolap_eki, pbm_başı
    mov edi, dolap
    mov esi, saklanan
    call dosyadan_oku
    xor ecx, ecx
    test eax, eax
    cmovs eax, ecx
    mov [saklanan_n], eax
    mov byte [canlı], 1
    call milisaniye
    mov [açılış], rax
    çekirdek ÇAYARLA, 0, 0x5401, eski_uç        ; TCGETS
    mov esi, eski_uç
    mov edi, ham_uç
    mov ecx, 64
    rep movsb
    mov dword [ham_uç], 0               ; girdi ve çıktı işlenmesin, yankılanmasın
    mov dword [ham_uç + 4], 0
    mov dword [ham_uç + 12], 0
    mov word [ham_uç + 17 + 5], 0       ; okumak beklemesin
    çekirdek ÇAYARLA, 0, 0x5402, ham_uç         ; TCSETS
    çekirdek ÇYAZ, 1, aç_dizisi, kapa_dizisi - aç_dizisi
.döngü:
    mov r14d, 1000000
    cmp byte [kes], 0
    je .sürdür
    mov byte [kes], 0
    mov eax, 1
    call kesme
    jmp .bak
.sürdür:
    call yürüt
.bak:
    call tuşlara_bak
    mov al, [durdu]
    or al, [kapat]
    jz .döngü
    çekirdek ÇYAZ, 1, kapa_dizisi, kullanış - kapa_dizisi
    çekirdek ÇAYARLA, 0, 0x5402, eski_uç
    çekirdek ÇÇIK, 0
