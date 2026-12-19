"""Offline build of fixed examples. Never part of a reader request or the site deploy."""

import ast
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from wasmtime import wat2wasm
from dsa import prepare

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
BIN = ROOT / "node_modules/.bin"
SPECS = json.loads((HERE / "examples.json").read_text())
ASSETS = ROOT / "src/assets/examples"
PY = "pocketpy-2.1.5"
JS = "quickjs-2025-09-13"


def source(spec):
    (article,) = (ROOT / "src/content/blog").glob(spec["post"] + ".md*")
    blocks = re.findall(r"^```(\w+)\n([\s\S]+?)^```", article.read_text(), re.M)
    (text,) = [
        code.strip()
        for lang, code in blocks
        if lang == spec["lang"]
        and hashlib.sha256(code.strip().encode()).hexdigest() == spec["sha256"]
    ]
    return text


def dsa_sample(spec):
    # One-based block numbers in reading order. Only explicitly listed templates
    # enter the guest, never another example's driver or previous runtime state.
    chapter = [s for s in SPECS if s["post"] == spec["post"]]
    index = chapter.index(spec)
    required = spec["requires"]
    if required != sorted(set(required)) or not all(1 <= i <= index for i in required):
        raise ValueError(f"Invalid prerequisites in {spec['post']} block {index + 1}")
    parts = [source(chapter[i - 1]) for i in required]
    parts.append(source(spec))
    if spec["fixture"]:
        parts.append(spec["fixture"])
    return "\n\n\n".join(parts)


def program(spec):
    if spec["post"].startswith("dsa-"):
        return prepare(dsa_sample(spec))
    code = source(spec)
    fixture = spec["fixture"]
    if spec["lang"] == "ts":
        js = subprocess.check_output(
            [
                "node",
                "--disable-warning=ExperimentalWarning",
                "--input-type=module",
                "-e",
                'import {stripTypeScriptTypes as strip} from "node:module";'
                'import {readFileSync} from "node:fs"; process.stdout.write(strip(readFileSync(0,"utf8")))',
            ],
            input=code,
            text=True,
        )
        return re.sub("^export ", "", js, flags=re.M) + "\n" + fixture
    if spec["lang"] == "cpp":
        return code
    if not spec["post"].startswith("transformer-"):
        return code + "\n" + fixture

    # PocketPy runs the original classes. Supply only the tensor operations used here,
    # replacing the large __main__ driver with a small, deterministic test case.
    tree = ast.parse(code)
    definitions = [node for node in tree.body if isinstance(node, (ast.FunctionDef, ast.ClassDef))]
    if not definitions:
        raise ValueError("No definitions")
    return "\n".join(
        [
            (HERE / "tensor.py").read_text(),
            *[ast.unparse(node) for node in definitions],
            (HERE / "fixtures" / (fixture + ".py")).read_text(),
        ]
    )


def meter(src, dest):
    # WABT emits flat WAT. Replace every WASI import without moving function indices.
    # Charge every loop header and non-empty function entry, including indirect calls.
    wat = subprocess.check_output([BIN / "wasm2wat", src], text=True)
    result = []
    pending = False
    for line in wat.splitlines():
        if line.startswith("  (import "):
            match = re.fullmatch(
                r'  \(import "wasi_snapshot_preview1" "(\w+)" (\(func .*\(type \d+\))\)\)', line
            )
            name, func = match.groups()
            if name == "clock_time_get":
                line = func + " local.get 2 i64.const 0 i64.store i32.const 0)"
            elif name in ["fd_close", "fd_read", "fd_fdstat_get", "fd_seek", "fd_write", "proc_exit"]:
                line = func + " unreachable)"
            else:
                raise ValueError("Unexpected import " + name)
        if pending and not line.startswith("    (local "):
            result.append("    call $charge")
            pending = False
        if line.startswith("  (func ") and not line.endswith("))"):
            pending = True
        result.append(line)
        if line.lstrip().startswith("loop "):
            result.append("    call $charge")
    if wat.count("\n  (memory ") != 1 or not re.search(r"^  \(memory \(;0;\) \d+ 256\)$", wat, re.M):
        raise ValueError("Require a single non-shared 16 MiB maximum memory")
    instrumented = (
        "\n".join(result).rstrip()[:-1]
        + """
  (global $remaining (export "remaining") (mut i32) (i32.const 12000000))
  (func $charge
    global.get $remaining i32.const 1 i32.sub global.set $remaining
    global.get $remaining i32.eqz if unreachable end)
)"""
    )
    dest.write_bytes(wat2wasm(instrumented))


def compile_group(lang, deps, tmp):
    specs = [s for s in SPECS if s["lang"] == lang]
    if [s["slot"] for s in specs] != list(range(len(specs))):
        raise ValueError("Invalid slot order")
    sources = [program(s) for s in specs]
    cc = [
        "zig",
        "c++" if lang == "cpp" else "cc",
        "-target",
        "wasm32-wasi",
        "-O2",
        "-DNDEBUG",
        "-mexec-model=reactor",
        "-Wl,--export=run",
        "-Wl,--export=output",
        "-Wl,--max-memory=16777216",
        "-Wl,-z,stack-size=524288",
        "-Wl,--strip-all",
        "-I",
        tmp,
    ]
    if lang == "cpp":
        names = ",".join(s["fixture"] for s in specs)
        header = (
            "\n".join(sources)
            + "\nstatic std::vector<int> (*const programs[])(const std::string&)={"
            + names
            + "};"
        )
        cc += ["-fno-exceptions", "-fno-rtti", HERE / "cpp.cpp"]
    else:
        header = (
            "static const char *const programs[] = {"
            + ",\n".join(json.dumps(s, ensure_ascii=False) for s in sources)
            + "};"
        )
        if lang == "python":
            cc += [
                "-DPK_ENABLE_OS=0",
                "-DPK_ENABLE_THREADS=0",
                "-D_WASI_EMULATED_PROCESS_CLOCKS",
                "-I",
                deps / PY / "include",
                *sorted((deps / PY / "src").rglob("*.c")),
                HERE / "python.c",
            ]
        else:
            # This release includes an unused setjmp.h unavailable on wasm32-wasi.
            dtoa = (deps / JS / "dtoa.c").read_text().replace("#include <setjmp.h>", "")
            (tmp / "dtoa.c").write_text(dtoa)
            cc += [
                "-DEMSCRIPTEN",
                '-DCONFIG_VERSION="2025-09-13"',
                "-I",
                deps / JS,
                *[deps / JS / f for f in ["quickjs.c", "libregexp.c", "libunicode.c", "cutils.c"]],
                tmp / "dtoa.c",
                HERE / "typescript.c",
            ]
    (tmp / "programs.h").write_text(header)
    src = tmp / (lang + ".wasm")
    subprocess.run([*cc, "-o", src], check=True)
    meter(src, ASSETS / src.name)


if __name__ == "__main__":
    if subprocess.check_output(["zig", "version"], text=True).strip() != "0.14.1":
        raise ValueError("Use Zig 0.14.1")
    with tempfile.TemporaryDirectory() as temp:
        for lang in ("cpp", "ts", "python"):
            compile_group(lang, Path(sys.argv[1]).resolve(), Path(temp))
    files = {
        p.stem: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(ASSETS.glob("*.wasm"))
    }
    inputs = [
        HERE / name
        for name in [
            "build.py",
            "dsa.py",
            "examples.json",
            "tensor.py",
            "python.c",
            "typescript.c",
            "cpp.cpp",
            "output.h",
        ]
    ]
    inputs.extend(sorted((HERE / "fixtures").glob("*.py")))
    digest = hashlib.sha256()
    for path in inputs:
        digest.update(path.read_bytes() + b"\0")
    slots = {s["sha256"]: {"lang": s["lang"], "slot": s["slot"]} for s in SPECS}
    hashes = {"modules": files, "inputs": digest.hexdigest(), "slots": slots}
    (HERE / "integrity.json").write_text(json.dumps(hashes, indent=2) + "\n")
