#include <stddef.h>
#include <string.h>

// The only output channel is a bounded span in the guest's own linear memory.
static char buffer[4096];
static int length;
static void write_text(const char *s) {
    size_t n = strlen(s);
    if (n > sizeof(buffer) - length) __builtin_trap();
    memcpy(buffer + length, s, n);
    length += n;
}

#ifdef __cplusplus
extern "C"
#endif
const char *output(void) { return buffer; }
