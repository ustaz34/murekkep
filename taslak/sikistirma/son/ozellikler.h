        // Metnin özellikleri (kaynak/model.kalem'in son bölümü)
#define ÇARP(x) (int32_t)((uint32_t)(x) * KARMA)
        t['B'] += 1; if (s) t['B'] = 0;
        if (s < 3) { t['S'] = 0; if (s) t['I'] = (int32_t)((uint32_t)t['I'] << 8 | v); }
        else { if (!t['S']) { t['V'] = t['U']; t['U'] = 0; t['I'] = (int32_t)((uint32_t)t['I'] << 8); } t['S'] = ÇARP(t['S'] + (v | 32)); }
        t['U'] = ÇARP(t['U'] + v); t['V'] = ÇARP(t['V'] + v);
        t['1'] = s; t['2'] = (int32_t)((uint32_t)t['D'] << 26); t['3'] = (int32_t)((uint32_t)t['D'] << 23); t['4'] = (int32_t)((uint32_t)t['D'] << 20); t['5'] = (int32_t)((uint32_t)t['D'] << 17); t['6'] = (int32_t)((uint32_t)t['D'] << 14);
        t['J'] = (int32_t)((uint32_t)t['I'] << 24); t['L'] = (int32_t)((uint32_t)t['I'] << 16); t['O'] = v >> 4;
        if (v == '"') t['K'] ^= 2; if (v == '#') t['K'] |= 1;
        if (v == '(' || v == '[') t['P']++; if (v == ')' || v == ']') t['P']--;
        *iz = (int32_t)((uint32_t)*iz << 8 | v); iz = izler + (v << 8 | t['b']); t['T'] = (int32_t)((uint32_t)*iz << 24);
        öz = (int32_t)((uint32_t)(öz + v) * KARMA << 6);
        { int32_t *a = yerler + ((uint32_t)öz >> 16); if ((eş < 0 ? 27 : B[eş]) == v) eş++; else eş = *a; *a = p; t['E'] = eş < 0 ? 27 : B[eş]; }
        if (v == 10) { önceki = satır; satır = p; t['K'] = 256; t['P'] = 0; }
        t['W'] = B[önceki + p - satır]; t['Y'] = B[önceki + p - satır] << 8 | B[önceki + p - satır - 1]; t['Z'] = B[önceki + p - satır] << 8 | (önceki + p - satır + 1 < p ? B[önceki + p - satır + 1] : 0);
