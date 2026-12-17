"""Optional offline check against native PyTorch. Only run with reviewed sources."""

import ast
import json
import hashlib
import re
from pathlib import Path

import torch

HERE = Path(__file__).resolve().parent
torch.set_num_threads(1)


def weights(rows, cols):
    return torch.tensor([((i * 13 + 3) % 29 - 14) / 32 for i in range(rows * cols)]).view(rows, cols)


def prepare(module):
    for param in module.parameters():
        if param.ndim == 2:
            param.copy_(weights(*param.shape))
    return module.eval()


def values(x):
    return x.flatten().tolist()


def tokens():
    return torch.tensor([[1, 2, 3, 4]])


def execute(src, fixture):
    env = dict(globals())
    exec(src, env)
    exec(fixture, env)
    flatten = env["values"]
    if "logits" in env:
        return flatten(env["logits"]) + [env["loss"].item()]
    if "dot" in env:
        return [env["dot"](10, 3), env["dot"](40, 33)]
    answer = flatten(env["out"])
    if "cache" in env:
        for tensor in env["cache"]:
            answer.extend(flatten(tensor))
    return answer


with torch.no_grad():
    for spec in json.loads((HERE / "examples.json").read_text()):
        if not spec["post"].startswith("transformer-"):
            continue
        article = HERE.parent / "src/content/blog" / (spec["post"] + ".mdx")
        (code,) = [
            src.strip()
            for src in re.findall(r"^```python\n([\s\S]+?)^```", article.read_text(), re.M)
            if hashlib.sha256(src.strip().encode()).hexdigest() == spec["sha256"]
        ]
        fixture = (HERE / "fixtures" / (spec["fixture"] + ".py")).read_text()
        definitions = "\n".join(
            ast.unparse(n)
            for n in ast.parse(code).body
            if isinstance(n, (ast.ClassDef, ast.FunctionDef))
        )
        expected = execute(code.split("if __name__")[0], fixture)
        actual = execute((HERE / "tensor.py").read_text() + "\n" + definitions, fixture)
        torch.testing.assert_close(torch.tensor(actual), torch.tensor(expected), atol=1e-5, rtol=1e-5)
        print(spec["fixture"], len(actual), "values OK")
