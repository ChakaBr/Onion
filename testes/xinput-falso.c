/* Só para o teste: ocupa o lugar da biblioteca de controle do Windows e devolve o estado escrito em um arquivo. Não vai no instalador. */
#include <windows.h>
#include <stdio.h>
#include <string.h>
typedef struct { DWORD n; WORD b; BYTE lt, rt; SHORT lx, ly, rx, ry; } ST;
__declspec(dllexport) DWORD WINAPI EstadoEx(DWORD i, ST *s) {
  char p[600]; unsigned b = 0; int lx = 0, ly = 0; FILE *f; memset(s, 0, sizeof *s); if (i) return 1167;
  if (!GetEnvironmentVariableA("ONION_PAD", p, sizeof p)) return 1167;
  f = fopen(p, "r"); if (!f) return 1167; if (fscanf(f, "%u %d %d", &b, &lx, &ly) < 1) b = 0; fclose(f);
  s->b = (WORD)b; s->lx = (SHORT)lx; s->ly = (SHORT)ly; return 0;
}
