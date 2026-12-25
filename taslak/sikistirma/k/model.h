// Kesin tam sayı modeli (deney sürümü): bütün hesap 32 bit + mulfix
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
typedef uint32_t u32; typedef int32_t i32; typedef uint8_t u8; typedef int64_t i64; typedef uint16_t u16;
static inline i32 mf(i32 a, i32 b) { return (i32)(((i64)a * b) >> 16); }
#define NB 20      // en çok bağlam
#define NOZ 128    // en çok özellik
typedef struct {
  int n; int uz[NB]; u8 oz[NB][8];      // bağlamlar: özellik listeleri
  int A, W0;                              // öğrenme hızı (stretch ölçeği), ilk ağırlık
  int esik;                               // |hata|^2>>16 bu değeri aşmazsa öğrenme yok
  int enust;                              // sayaç sınırı
  int sev;                                // grupta karar sayısı (2 ya da 3)
  int boy;                                // tablo sözcük sayısı
  int denet;                              // denetim baytı var mı
  int karma;                              // özet karıştırma türü
  int son;                                // olasılık sınırı (65536-son)
  int apm; int apmh;                      // son düzeltme
  int secim[3];                           // seçici türleri
  int stbit;                              // stretch dizini bit sayısı
  int ek[8]; u8 agac[128];                // ağaç: sınıfların ek bitleri, simgeler
  int smc;                                // ilk tahmin payı
  int ham;                                // 1: her bayt ham 8 karar
  int serbest[8];
} Par;
extern u32 (*OZ)[NOZ];   // OZ[i][k]: i. bayt çözülürken k. özellik
double olc(const u8 *B, int n, const Par *P, float *bayt);
