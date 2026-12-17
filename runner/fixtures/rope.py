cos, sin = precompute_rope_cache(41, 8)
q = weights(1, 8).view(1, 1, 1, 8)
k = weights(1, 8).view(1, 1, 1, 8) + 0.25


def dot(i, j):
    a = q * cos[:, :, i : i + 1, :] + rotate_half(q) * sin[:, :, i : i + 1, :]
    b = k * cos[:, :, j : j + 1, :] + rotate_half(k) * sin[:, :, j : j + 1, :]
    return (a * b).sum().item()


print("位置 (10, 3) 的内积:", round(dot(10, 3), 6))
print("位置 (40, 33) 的内积:", round(dot(40, 33), 6))
print("误差:", round(abs(dot(10, 3) - dot(40, 33)), 7))
