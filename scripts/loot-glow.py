#!/usr/bin/env python3
"""地下城装备掉落的光（12-23）：picker/glow.webp（地上一圈光 + 往上的柔光）按稀有度换色，上边慢慢淡掉 → dungeon/loot_0～4.webp。python3 scripts/loot-glow.py"""
import numpy as np
from PIL import Image
C = [(236, 228, 210), (92, 214, 84), (64, 158, 255), (190, 88, 255), (255, 166, 28)]  # 普通、稀有、精良、史诗、传说
src = Image.open('public/sprites/picker/glow.webp').convert('RGBA'); w, h = src.size; a = np.array(src).astype(np.float32)
v = a[..., :3].max(-1) / 255; y = np.linspace(0, 1, h)[:, None]
for i, c in enumerate(C):
    c = np.array(c, np.float32); k = np.clip((v - 0.72) / 0.28, 0, 1)[..., None] * 0.75  # 最亮的地方偏白
    o = np.zeros_like(a); o[..., :3] = c * (1 - k) + 255 * k; fade = np.clip(y / 0.62, 0, 1) ** 1.3
    o[..., 3] = np.clip(a[..., 3] * fade * 1.5, 0, 255); Image.fromarray(o.astype(np.uint8)).resize((w // 2, h // 2), Image.LANCZOS).save(f'public/sprites/dungeon/loot_{i}.webp', quality=82, method=6)
