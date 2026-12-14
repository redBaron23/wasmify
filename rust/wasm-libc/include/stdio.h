#pragma once
#include <stddef.h>
typedef struct FILE FILE;
#define stderr ((FILE *)0)
#define stdout ((FILE *)0)
int fprintf(FILE *f, const char *fmt, ...);
int printf(const char *fmt, ...);
int snprintf(char *buf, size_t n, const char *fmt, ...);
