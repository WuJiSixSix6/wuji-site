#include "quickjs.h"
#include "output.h"
#include "programs.h"

int run(unsigned slot) {
    if (slot >= sizeof(programs) / sizeof(*programs)) return -1;
    JSRuntime *rt = JS_NewRuntime();
    if (!rt) return -1;
    JS_SetMemoryLimit(rt, 4 << 20);
    JSContext *ctx = JS_NewContext(rt);
    if (!ctx) return -1;
    // Only build-time constants. No JS module loader or host functions.
    const char *source = programs[slot];
    JSValue result = JS_Eval(ctx, source, strlen(source), "example.js", JS_EVAL_TYPE_GLOBAL);
    if (!JS_IsString(result)) return -1;
    const char *text = JS_ToCString(ctx, result);
    if (!text) return -1;
    write_text(text);
    JS_FreeCString(ctx, text);
    JS_FreeValue(ctx, result);
    JS_FreeContext(ctx);
    JS_FreeRuntime(rt);
    return length;
}
