#include "pocketpy.h"
#include "output.h"
#include "programs.h"
#include <time.h>

// No host clock, file loader, command line, or stdin.
clock_t clock(void) { return 0; }
static char *no_files(const char *path) { return NULL; }
static int no_input(void) { return -1; }

int run(unsigned slot) {
    if (slot >= sizeof(programs) / sizeof(*programs)) return -1;
    py_initialize();
    py_callbacks()->print = write_text;
    py_callbacks()->importfile = no_files;
    py_callbacks()->getchr = no_input;
    bool ok = py_exec(programs[slot], "example.py", EXEC_MODE, NULL);
    if (!ok) {
        length = 0;
        write_text(py_formatexc());
    }
    py_finalize();
    return ok ? length : -length;
}
