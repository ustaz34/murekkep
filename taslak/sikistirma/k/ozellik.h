// Metin özellikleri: Kalem'de ucuza hesaplanabilen tanımlarıyla (üst küme)
static const u32 KK = 0x2F0B4C47u;
static void metin_ozellikleri(const u8 *B, int n, const u8 *SN) { // SN: harfin sınıfı 0..7; harf sınıfları > 2
  u32 dizi = 0, toplu = 0, im = 0, nok = 0; u32 H[4] = {0}, F[4] = {0}; u32 w0 = 0, w1 = 0, w2 = 0; int kel = 0, kip = 0; int satir = 0, onceki = 0; u32 ilk = 0, ilksoz = 0; int ilkbitti = 0; u32 sh = 0;
  static u32 T1[256], T2[65536]; memset(T1, 0, sizeof T1); memset(T2, 0, sizeof T2);
  static int m5[1 << 18], m7[1 << 18]; memset(m5, 0, sizeof m5); memset(m7, 0, sizeof m7); u32 h5 = 0, h7 = 0; int e5 = 0, u5 = 0, e7 = 0, u7 = 0; int eb = 0; u32 cagri = 0; int derin = 0; u32 yigin[64] = {0}; int arg = 0; int sozno = 0; u32 esit = 0; int kb = 0; u32 fw0 = 0, fw1 = 0; int der2 = 0; u32 cag2 = 0;
#define C(k) (i >= (k) ? B[i - (k)] : 0)
  for (int i = 0; i < n; i++) { u32 *o = OZ[i]; memset(o, 0, sizeof OZ[0]);
    for (int k = 0; k < 6; k++) o[k] = C(k + 1);
    o[7] = dizi; o[8] = kip;
    // sınıf dizisi: son 1,2,3,4,5,6,8,10 sınıf
    o[10] = dizi << 29; o[11] = dizi << 26; o[12] = dizi << 23; o[13] = dizi << 20; o[14] = dizi << 17; o[15] = dizi << 14; o[16] = dizi << 8; o[17] = dizi;
    // toplu sınıf dizisi (yan yana aynı sınıflar bir sayılır)
    o[20] = toplu << 26; o[21] = toplu << 23; o[22] = toplu << 20; o[23] = toplu << 17; o[24] = toplu << 14; o[25] = toplu << 8; o[26] = toplu;
    // imler: boşluksuz söz/noktalama dizisi
    o[30] = im << 24; o[31] = im << 16; o[32] = im << 8; o[33] = im; 
    // noktalama dizisi (sözsüz)
    o[35] = nok << 24; o[36] = nok << 16; o[37] = nok << 8;
    // son sözlerin başından beri metin; F: küçük harfle
    o[40] = H[0]; o[41] = H[1]; o[42] = H[2]; o[43] = H[3]; o[44] = F[0]; o[45] = F[1]; o[46] = F[2]; o[47] = F[3];
    o[50] = w0; o[51] = w1; o[52] = w2;
    // satır
    int col = i - satir; o[55] = B[onceki + col]; o[56] = onceki + col + 1 < i ? B[onceki + col + 1] : 0; o[57] = col; o[58] = ilk; o[59] = ilk & 63; o[60] = ilk >> 6; o[61] = ilksoz; o[62] = sh; o[63] = B[onceki + col] | (onceki + col + 1 < i ? B[onceki + col + 1] : 0) << 8; if (i < 2) o[55] = o[56] = o[63] = 0;
    // eşleşme
    o[65] = u5 ? B[e5] : 0; o[66] = u5 > 7 ? 7 : u5; o[67] = u5 > 15 ? 15 : u5; o[68] = u7 ? B[e7] : 0; o[69] = u7 > 15 ? 15 : u7; o[70] = eb ? B[eb] : 0; o[71] = u5 ? B[e5] | B[e5 + 1 < i ? e5 + 1 : e5] << 8 : 0;
    // izleyenler
    o[75] = T1[C(1)] << 24; o[76] = T1[C(1)] << 16; o[77] = T2[C(1) | C(2) << 8] << 24; o[78] = T2[C(1) | C(2) << 8] << 16;
    // ayraç
    o[80] = cagri; o[81] = derin; o[82] = yigin[derin & 63]; o[83] = arg; o[84] = sozno; o[85] = esit; o[86] = kb;
    o[101] = T2[C(1) | C(2) << 8]; o[102] = T1[C(1)]; o[95] = fw0; o[96] = fw1; o[97] = der2; o[98] = cag2; o[90] = C(1) >> 4; o[91] = C(2) >> 4; o[92] = C(3) >> 4; o[93] = C(1) | 32; o[94] = C(2) | 32;
    int v = B[i], s = SN[v], hf = s > 2;
    T1[C(1)] = T1[C(1)] << 8 | v; { u32 q = C(1) | C(2) << 8; T2[q] = T2[q] << 8 | v; }
    dizi = dizi << 3 | s; if (s != (int)(toplu & 7)) toplu = toplu << 3 | s;
    if (hf) { if (!kel) { memmove(H + 1, H, 12); H[0] = 0; memmove(F + 1, F, 12); F[0] = 0; im <<= 8; w2 = w1; w1 = w0; w0 = 0; sozno++; } kel = 1; w0 = (w0 + v) * KK; } else { if (kel && !ilkbitti) { ilksoz = w0; ilkbitti = 1; } kel = 0; if (s) { im = im << 8 | v; nok = nok << 8 | v; } }
    for (int k = 0; k < 4; k++) { H[k] = (H[k] + v) * KK; F[k] = (F[k] + (v | 32)) * KK; }
    sh = (sh + v) * KK;
    if (ilk < 64) ilk += s ? v << 6 : 1;
    if (hf) fw0 = (fw0 + (v | 32)) * KK; else { if (fw0) fw1 = fw0; fw0 = 0; }
    if (v == '(' || v == '[' || v == '{') { der2++; cag2 = fw1; } if (v == ')' || v == ']' || v == '}') { der2--; cag2 = 0; } if (v == 10) { der2 = 0; cag2 = 0; }
    if (v == '=' ) esit = w0;
    if (v == '(' || v == '[' || v == '{') { cagri = (kel || hf ? w0 : 0) * 31 + v; if (B[i - (i > 0)] == ' ') cagri = v; if (derin < 63) derin++; yigin[derin] = cagri; arg = 0; }
    if (v == ')' || v == ']' || v == '}') { if (derin) derin--; cagri = 0; }
    if (v == ',') arg++;
    if (v == '"') kip ^= 2; if (v == '#') kip |= 1; if (v == ' ') kb++; else kb = 0;
    if (v == 10) { kip = 0; onceki = satir; satir = i + 1; ilk = 0; ilksoz = 0; ilkbitti = 0; sh = 0; derin = 0; cagri = 0; arg = 0; sozno = 0; esit = 0; }
    h5 = (h5 + v) * (0x2F0B4C47u << 6); h7 = (h7 + v) * (0x2F0B4C47u << 4);
    if (u5 && B[e5] == v) { u5++; e5++; } else { u5 = 0; e5 = 0; } if (!u5) { e5 = m5[h5 >> 14]; u5 = e5 != 0; } m5[h5 >> 14] = i + 1;
    if (u7 && B[e7] == v) { u7++; e7++; } else { u7 = 0; e7 = 0; } if (!u7) { e7 = m7[h7 >> 14]; u7 = e7 != 0; } m7[h7 >> 14] = i + 1;
    if (eb && B[eb] == v) eb++; else eb = m5[h5 >> 14] - 0 == i + 1 ? 0 : 0; if (!eb) eb = e5;
  }
}
// Kod özellikleri
static void kod_ozellikleri(const u8 *B, int n) { u32 kg = 0, son[32] = {0}; u32 yazan[256] = {0}; int uzun = 0; static int m[1 << 18]; memset(m, 0, sizeof m); int e = 0, u = 0; u32 h = 0;
  for (int i = 0; i < n; i++) { u32 *o = OZ[i]; memset(o, 0, sizeof OZ[0]); int p = i & 3; o[0] = p; for (int q = 0; q < 3; q++) o[1 + q] = q < p ? C(p - q) : 0;
    for (int q = 0; q < 5; q++) for (int z = 0; z < 4; z++) o[4 + q * 4 + z] = C(p + 4 * (q + 1) - z);
    int k0 = p ? C(p) & 31 : 0; o[24] = kg; o[25] = kg << 16; o[26] = kg << 8; o[27] = uzun; o[28] = u ? B[e] : 0; o[29] = u > 7 ? 7 : u; o[30] = p ? son[k0] >> 8 & 255 : 0; o[31] = p ? son[k0] >> 16 & 255 : 0; o[32] = p ? son[k0] >> 24 : 0; o[33] = o[4] & 31; o[34] = o[8] & 31; o[35] = o[1] & 31;
    o[36] = yazan[o[5]]; o[37] = p >= 2 ? yazan[o[2]] : 0; o[38] = p >= 3 ? yazan[o[3]] : 0; o[39] = o[5] - o[9]; o[40] = p >= 2 ? o[2] - o[5] : 0; o[41] = p >= 3 ? o[3] - o[2] : 0; o[43] = o[4] >> 7; o[45] = C(1); o[46] = C(2); o[47] = C(3); o[48] = C(4); o[49] = C(5); o[50] = C(6); o[51] = C(8);
    int v = B[i]; if (p == 3) { u32 w = C(3) | C(2) << 8 | C(1) << 16 | (u32)v << 24; if (uzun) uzun = 0; else { int k = w & 31; kg = kg << 8 | (w & 255); son[k] = w; yazan[w >> 8 & 255] = k + 1; uzun = k == 2; } }
    h = (h + v) * (KK << 6); if (u && B[e] == v) { u++; e++; } else u = 0; u32 q = (h + p * 0x1234567) >> 14; if (!u) { e = m[q]; u = e != 0; } m[q] = i + 1; } }
