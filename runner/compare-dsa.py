"""Optional local check. Run only on trusted, reviewed articles and fixtures."""

import subprocess
import sys

from build import SPECS, dsa_sample


def main():
    checked = 0
    for spec in SPECS:
        if not spec["post"].startswith("dsa-"):
            continue
        # Run the complete Python sample that readers can copy, before PocketPy
        # compatibility changes. Do not import or run article text in site builds.
        result = subprocess.run(
            [sys.executable, "-I", "-X", "utf8", "-"],
            input=dsa_sample(spec),
            encoding="utf-8",
            capture_output=True,
            timeout=5,
        )
        if result.returncode or result.stdout.rstrip() != spec["expected"]:
            raise RuntimeError(
                f"{spec['post']} · {spec['label']}\n"
                f"Expected {spec['expected']!r}, got {result.stdout!r}\n{result.stderr}"
            )
        checked += 1
    print(f"Verified {checked} complete examples in CPython")


if __name__ == "__main__":
    main()
