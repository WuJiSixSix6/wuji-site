"""Offline syntax and stdlib compatibility for the fixed DSA samples on PocketPy 2.1.5."""

import ast
from textwrap import dedent


# Only the subset used by the published inputs. Never loaded from a web request.
IMPORTS = {
    "from string import ascii_lowercase": 'ascii_lowercase = "abcdefghijklmnopqrstuvwxyz"',
    "from string import ascii_uppercase": 'ascii_uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"',
    "from math import dist": """
        from math import sqrt
        def dist(a, b):
            return sqrt((a[0]-b[0])**2 + (a[1]-b[1])**2)
    """,
    "from itertools import count": """
        def count():
            i = 0
            while True:
                yield i
                i += 1
    """,
    "from random import randrange": """
        from random import randint
        def randrange(l, r):
            return randint(l, r - 1)
    """,
    "from collections import deque": """
        from collections import deque as _deque
        class deque(_deque):
            def __getitem__(self, i):
                if i >= len(self) or i < -len(self):
                    raise IndexError(i)
                return self._data[(self._head + i % len(self)) % self._capacity]
    """,
}

SETDEFAULT = """
def _setdefault(table, key, default):
    if key not in table:
        table[key] = default
    return table[key]
"""

MOD_POW = """
def pow(x, n, mod):
    result = 1
    while n:
        if n & 1:
            result = result * x % mod
        x = x * x % mod
        n //= 2
    return result
"""


class PocketSyntax(ast.NodeTransformer):
    def visit_GeneratorExp(self, node):
        # Bounded, side-effect-free sums, comparisons and sorting of small fixtures.
        return ast.ListComp(self.visit(node.elt), [self.visit(g) for g in node.generators])

    def visit_Call(self, node):
        self.generic_visit(node)
        if isinstance(node.func, ast.Attribute) and node.func.attr == "setdefault":
            node.args.insert(0, node.func.value)
            node.func = ast.Name("_setdefault", ast.Load())
        return node

    def visit_FunctionDef(self, node):
        self.generic_visit(node)
        params = node.args
        # PocketPy accepts literal defaults. The article sort keys and IDA* limit
        # have no None-valued calls, so those defaults can be bound at entry.
        for i, value in enumerate(params.defaults):
            if isinstance(value, (ast.Lambda, ast.Name)):
                name = params.args[i - len(params.defaults)].arg
                params.defaults[i] = ast.Constant(None)
                node.body.insert(0, ast.parse(f"if {name} is None: {name} = {ast.unparse(value)}").body[0])
        if params.kwonlyargs:
            assert all(params.kw_defaults) and not params.vararg
            params.args.extend(params.kwonlyargs)
            params.defaults.extend(params.kw_defaults)
            params.kwonlyargs = []
            params.kw_defaults = []
        return node


def prepare(code):
    text = ast.unparse(PocketSyntax().visit(ast.parse(code)))
    for line, shim in IMPORTS.items():
        text = text.replace(line, dedent(shim).strip())
    if "_setdefault(" in text:
        text = SETDEFAULT + "\n" + text
    if "pow(" in text:
        text = MOD_POW + "\n" + text
    return text
