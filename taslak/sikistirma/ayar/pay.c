#include "ayar.c"
int main(int n, char **v) {
    FILE *f = fopen(v[1], "rb"); fseek(f, 0, SEEK_END); BOY = ftell(f); rewind(f); M = calloc(BOY + 64, 1); M += 16; if (fread(M, 1, BOY, f)) fclose(f);
    HAM = atoi(v[2]); Ayar A = {.hız = atoi(v[3]), .ağırlık = strtol(v[4], 0, 0)};
    char *b = strtok(v[5], " "); for (int i = 0; b && i < UZMAN; i++, b = strtok(0, " ")) strcpy((char *)A.uzman[i], b);
    memset(A.harfler, ' ', 8); memcpy(A.harfler + 8, v[6], 48);
    float *pay = malloc(BOY * 4); double t = tart(&A, 1e18, pay); fprintf(stderr, "%.1f\n", t / 8); fwrite(pay, 4, BOY, stdout); }
