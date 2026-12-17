#include <string>
#include <vector>
#include <stdio.h>
#include "output.h"
#include "programs.h"

extern "C" int run(unsigned slot) {
    if (slot >= sizeof(programs) / sizeof(*programs)) return -1;
    auto values = programs[slot]("ABABACA");
    write_text("[");
    for (size_t i = 0; i < values.size(); ++i) {
        char number[16];
        snprintf(number, sizeof(number), "%d", values[i]);
        if (i) write_text(", ");
        write_text(number);
    }
    write_text("]");
    return length;
}
