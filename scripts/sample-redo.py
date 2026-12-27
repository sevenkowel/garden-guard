#!/usr/bin/env python3
"""样稿对比页：python3 scripts/sample-redo.py → public/_mock/wiki/样稿对比.html（图都塞在一个文件里，双击就能开）"""
import base64, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = f'{ROOT}/public/sprites/'; N = f'{ROOT}/public/_mock/sample9/'
b = lambda f: 'data:image/webp;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
FOE = [('zombie_normal', '普通僵尸', 'battle/zombie_normal', 'zombies/mon_lantern', '灯笼僵尸'), ('zombie_bucket', '铁桶僵尸', 'battle/zombie_bucket', 'zombies/mon_croc', '岩浆鳄鱼'), ('mob_castle_knight', '僵尸骑士', 'dungeon/mob_castle_knight', 'zombies/mon_thorn_knight', '荆棘骑士'), ('mob_mush_snail', '苔藓蜗牛', 'dungeon/mob_mush_snail', 'zombies/mon_mudsnail', '泥巴蜗牛'), ('boss_batking', '蝙蝠王', 'zombies/boss_batking', 'zombies/boss_wolf_king', '狼王'), ('boss_king', '终极僵尸王', 'zombies/boss_king', 'zombies/boss_jade_dragon', '玉龙')]
I = {'bg': b(P + 'battle/bg3_meadow.webp'), 'pea': b(P + 'plants/pea.webp'), 'fire': b(P + 'plants/fire_pea.webp') if os.path.exists(P + 'plants/fire_pea.webp') else b(P + 'plants/chili.webp') if os.path.exists(P + 'plants/chili.webp') else b(P + 'plants/pea.webp'), 'ice': b(P + 'plants/ice_pea.webp'), 'sunflower': b(P + 'plants/sunflower.webp'), 'oaura': b(P + 'battle/fx_aura_sun.webp')}
for e in ('fire', 'ice'): I[f'o{e}s'], I[f'o{e}h'] = b(P + f'battle/fx_el_{e}_shot.webp'), b(P + f'battle/fx_el_{e}_hit.webp')
for k in ('fx_adv_pea', 'fx_el_fire', 'fx_el_ice', 'fx_aura_sun_single'): I[k] = b(N + k + '.webp')
rows = []
for k, n, old, ref, rn in FOE:
    I[k + '_o'] = b(P + old + '.webp')
    for x in 'ab': I[f'{k}_{x}'] = b(N + f'{k}_{x}.webp'); I[f'{k}_r{x}'] = b(P + f'{ref}_{x}.webp')
    rows.append([k, n, k.startswith('boss_'), rn])
open(f'{ROOT}/public/_mock/wiki/样稿对比.html', 'w').write(open(f'{ROOT}/scripts/sample-redo.html').read().replace('/*DATA*/', f'const I={json.dumps(I)},FOE={json.dumps(rows, ensure_ascii=False)};'))
