gqa = prepare(GroupedQueryAttentionWithCache(8, 2, 1))
x = weights(7, 8).view(1, 7, 8)
out, cache = gqa(x[:, :4, :])
print("Prefill:", tuple(out.shape), "K:", tuple(cache[0].shape))
for i in range(4, 7):
    out, cache = gqa(x[:, i : i + 1, :], kv_cache=cache)
    print("Decode", i - 3, "缓存长度:", cache[0].shape[2], "首项:", round(values(out)[0], 5))
