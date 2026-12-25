            /* Harfin öğrettikleri; kaynak/model.kalem'in sonundaki satırlar */
            t['B'] = (t['B'] + 1) * (s < 1);
            if (s < 3) { t['S'] = 0; if (s) t['N'] = SOLA(t['N'], 8) | d; }
            else {
                if (!t['S']) { t['V'] = t['U']; t['U'] = 0; t['N'] = SOLA(t['N'], 8); }
                t['S'] = ÇARP(t['S'] + (d | 32));
            }
            t['U'] = ÇARP(t['U'] + d);
            t['1'] = s; t['6'] = SOLA(t['D'], 14); t['M'] = SOLA(t['N'], 24);
            t['K'] = (t['K'] ^ (d == '"') * 2) | (d == '#');
            t['A'] += (d == '(') + (d == '[') - (d == ')') - (d == ']');
            if (iz >= 0) izleyen[iz] = d;
            iz = d << 8 | t['b']; t['T'] = izleyen[iz];
            if (d == '\n') { önceki = satır; satır = p; t['K'] = 256; t['A'] = 0; }
            t[220] = M[önceki + p - satır];
