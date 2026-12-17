"""Small dense, row-major forward operations for the four fixed article fixtures.
No training, device support, model files or external Python modules.
"""

import math


def product(shape):
    n = 1
    for size in shape:
        n *= size
    return n


def index_list(shape):
    indices = [[]]
    for n in shape:
        result = []
        for idx in indices:
            result.extend([idx + [i] for i in range(n)])
        indices = result
    return indices


def offset(index, shape):
    n = 0
    for i, size in zip(index, shape):
        n = n * size + i
    return n


class Tensor:
    def __init__(self, data, shape):
        self.data = data
        self.shape = list(shape)
        assert product(shape) == len(data)

    def view(self, *shape):
        if -1 in shape:
            shape = [len(self.data) // -product(shape) if n == -1 else n for n in shape]
        return Tensor(self.data, shape)

    def contiguous(self):
        return self

    def float(self):
        return self

    def size(self, dim):
        return self.shape[dim]

    def item(self):
        return self.data[0]

    def sum(self):
        return Tensor([sum(self.data)], (1,))

    def map(self, fn):
        return Tensor([fn(x) for x in self.data], self.shape)

    def cos(self):
        return self.map(math.cos)

    def sin(self):
        return self.map(math.sin)

    def __neg__(self):
        return self.map(lambda x: -x)

    def __truediv__(self, k):
        return self.map(lambda x: x / k)

    def __rpow__(self, k):
        return self.map(lambda x: k**x)

    def __rtruediv__(self, k):
        return self.map(lambda x: k / x)

    def pow(self, k):
        return self.map(lambda x: x**k)

    def binary(self, other, fn):
        if not isinstance(other, Tensor):
            return self.map(lambda x: fn(x, other))
        if self.shape == other.shape:
            return Tensor([fn(a, b) for a, b in zip(self.data, other.data)], self.shape)
        # All examples broadcast the right operand into the left one.
        padded = [1] * (len(self.shape) - len(other.shape)) + other.shape
        assert all([b == 1 or b == a for a, b in zip(self.shape, padded)])
        out = []
        for i, idx in enumerate(index_list(self.shape)):
            key = [0 if n == 1 else k for k, n in zip(idx, padded)]
            out.append(fn(self.data[i], other.data[offset(key, padded)]))
        return Tensor(out, self.shape)

    def __add__(self, other):
        return self.binary(other, lambda a, b: a + b)

    def __sub__(self, other):
        return self.binary(other, lambda a, b: a - b)

    def __mul__(self, other):
        return self.binary(other, lambda a, b: a * b)

    def masked_fill(self, mask, value):
        return self.binary(mask, lambda a, b: value if b else a)

    def __matmul__(self, other):
        a, b = self.shape, other.shape
        m, k, n = a[-2], a[-1], b[-1]
        assert k == b[-2] and (a[:-2] == b[:-2] or len(b) == 2)
        out = []
        for batch in range(product(a[:-2])):
            base = batch * k * n if len(b) > 2 else 0
            for row in range(m):
                left = (batch * m + row) * k
                for col in range(n):
                    z = 0.0
                    for j in range(k):
                        z += self.data[left + j] * other.data[base + j * n + col]
                    out.append(z)
        return Tensor(out, a[:-1] + [n])

    def __getitem__(self, keys):
        if not isinstance(keys, tuple):
            keys = (keys,)
        dims = []
        out = []
        for key in keys:
            if key is None:
                out.append(1)
            elif key is ...:
                for n in self.shape[: len(self.shape) - len(keys) + 1]:
                    dims.append(list(range(n)))
                    out.append(n)
            elif isinstance(key, int):
                dims.append([key])
            else:
                values = list(range(self.shape[len(dims)]))[key]
                dims.append(values)
                out.append(len(values))
        for n in self.shape[len(dims) :]:
            dims.append(list(range(n)))
            out.append(n)
        assert len(dims) == len(self.shape)
        pos = [0]
        for n, indices in zip(self.shape, dims):
            new_pos = []
            for start in pos:
                new_pos.extend([start * n + i for i in indices])
            pos = new_pos
        return Tensor([self.data[i] for i in pos], out)

    def unbind(self, dim=0):
        key = [slice(None, None, None)] * len(self.shape)
        result = []
        for i in range(self.shape[dim]):
            key[dim] = i
            result.append(self[tuple(key)])
        return result

    def transpose(self, a, b):
        shape = list(self.shape)
        shape[a], shape[b] = shape[b], shape[a]
        out = []
        for idx in index_list(shape):
            key = list(idx)
            key[a], key[b] = key[b], key[a]
            out.append(self.data[offset(key, self.shape)])
        return Tensor(out, shape)

    def repeat_interleave(self, count, dim=0):
        shape = list(self.shape)
        shape[dim] *= count
        out = []
        for idx in index_list(shape):
            key = list(idx)
            key[dim] //= count
            out.append(self.data[offset(key, self.shape)])
        return Tensor(out, shape)

    def mean(self, dim=-1, keepdim=True):
        assert dim == -1 and keepdim
        n = self.shape[-1]
        values = [sum(self.data[i : i + n]) / n for i in range(0, len(self.data), n)]
        return Tensor(values, self.shape[:-1] + [1])


class Module:
    def __init__(self):
        self.training = False

    def register_buffer(self, name, value, persistent=False):
        setattr(self, name, value)

    def __call__(self, *args, **kwargs):
        return self.forward(*args, **kwargs)


def weights(rows, cols):
    return Tensor([((i * 13 + 3) % 29 - 14) / 32.0 for i in range(rows * cols)], (rows, cols))


class Linear(Module):
    def __init__(self, cols, rows, bias=False):
        assert not bias
        self.weight = weights(rows, cols)

    def forward(self, x):
        return x @ self.weight.transpose(0, 1)


class Embedding(Module):
    def __init__(self, rows, cols):
        self.weight = weights(rows, cols)

    def forward(self, x):
        n = self.weight.shape[-1]
        data = []
        for i in x.data:
            data.extend(self.weight.data[i * n : i * n + n])
        return Tensor(data, x.shape + [n])


class NN:
    pass


nn = NN()
nn.Module = Module
nn.Linear = Linear
nn.Embedding = Embedding
nn.Parameter = lambda x: x
nn.ModuleList = list


class Ops:
    def arange(self, *args, **kwargs):
        values = list(range(*args))
        return Tensor(values, (len(values),))

    def ones(self, *shape, **kwargs):
        return Tensor([1.0] * product(shape), shape)

    def triu(self, x, diagonal=0):
        m, n = x.shape
        return Tensor([j - i >= diagonal for i, j in index_list(x.shape)], x.shape)

    def outer(self, a, b):
        data = []
        for x in a.data:
            data.extend([x * y for y in b.data])
        return Tensor(data, (a.shape[0], b.shape[0]))

    def cat(self, xs, dim=0):
        shape = list(xs[0].shape)
        dim = dim % len(shape)
        shape[dim] = sum([x.shape[dim] for x in xs])
        data = []
        for i in range(product(shape[:dim])):
            for x in xs:
                size = product(x.shape[dim:])
                data.extend(x.data[i * size : (i + 1) * size])
        return Tensor(data, shape)

    def rsqrt(self, x):
        return x.map(lambda a: 1 / math.sqrt(a))

    def silu(self, x):
        return x.map(lambda a: a / (1 + math.exp(-a)))

    def dropout(self, x, p=0.0, training=False):
        assert p == 0
        return x

    def softmax(self, x, dim=-1):
        assert dim == -1
        out = []
        n = x.shape[-1]
        for i in range(0, len(x.data), n):
            row = x.data[i : i + n]
            peak = max(row)
            exps = [math.exp(v - peak) for v in row]
            total = sum(exps)
            out.extend([v / total for v in exps])
        return Tensor(out, x.shape)

    def scaled_dot_product_attention(self, q, k, v, is_causal=False):
        s = (q @ k.transpose(-2, -1)) / math.sqrt(q.shape[-1])
        if is_causal:
            mask = self.triu(self.ones(s.shape[-2], s.shape[-1]), 1)
            s = s.masked_fill(mask, float("-inf"))
        return self.softmax(s, -1) @ v

    def cross_entropy(self, scores, labels):
        p = self.softmax(scores, -1)
        loss = [-math.log(p.data[i * scores.shape[1] + y]) for i, y in enumerate(labels.data)]
        return Tensor([sum(loss) / len(loss)], (1,))


torch = Ops()
torch.Tensor = Tensor
torch.bool = bool
F = torch


def prepare(module):
    return module


def values(x):
    return x.data


def tokens():
    return Tensor([1, 2, 3, 4], (1, 4))
