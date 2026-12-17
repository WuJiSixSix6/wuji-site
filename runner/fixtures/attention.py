attn = prepare(MultiHeadCausalAttention(8, 2, max_seq_len=4))
out = attn(weights(4, 8).view(1, 4, 8))
print("输出维度:", tuple(out.shape))
print("首个词元:", [round(v, 5) for v in values(out)[:8]])
