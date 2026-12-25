"""앱의 캐릭터 그림(PartsData.kt, CharacterActivity.kt)을 웹에서 쓸 parts.js로 옮긴다. 앱 그림을 바꾸면 다시 돌린다."""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).parent; SRC = HERE.parents[1] / 'android/app/src/main/java/kr/bbok/ppyok'
t = (SRC / 'PartsData.kt').read_text('utf-8')
def block(name): i = t.index(f'val {name}:'); return t[i:t.index('\n    )\n', i)]
def maps(b): return {m[1]: m[2] for m in re.finditer(r'"(\w+)" to mapOf\((.*?)\n?\s*\),\n?(?=\s*"\w+" to mapOf|\s*$)', b + '\n', re.S)}
svg = {c: dict(re.findall(r'"(\w+)" to """(.*?)"""', b, re.S)) for c, b in maps(block('SVG')).items()}
names = {c: dict(re.findall(r'"(\w+)" to "([^"]+)"', b)) for c, b in maps(block('NAMES')).items()}
options = {m[1]: re.findall(r'"(\w+)"', m[2]) for m in re.finditer(r'"(\w+)" to listOf\(([^)]*)\)', block('OPTIONS'))}
geo = {m[1]: [float(x.strip().rstrip('f')) for x in m[2].split(',')] for m in re.finditer(r'"(\w+)" to floatArrayOf\(([^)]*)\)', block('GEO'))}
p = (SRC / 'Parts.kt').read_text('utf-8'); swatches = [['#' + c, n] for n, c in re.findall(r'"([^"]+)" to 0xFF(\w{6})\.toInt', p[p.index('val SWATCHES'):])]
a = (SRC / 'CharacterActivity.kt').read_text('utf-8'); ready = [['뾱이', {}]]
for n, b in re.findall(r'"([^"]+)" to Parts\((.*?)\)(?:,\n|\n)', a):
    ready.append([n, {k: ('#' + v[6:12] if v.startswith('c(0xFF') else v.strip('"') if v.startswith('"') else float(v.rstrip('f'))) for k, v in re.findall(r'(\w+) = (c\(0x\w+\)|"\w+"|-?[\d.]+f)', b)}])
assert set(svg) == set(names) == set(options) and all(o in svg[c] and o in names[c] for c in options for o in options[c]) and len(geo) == 8 and len(ready) == a.count('" to Parts') and len(swatches) == 12
out = 'const PPYOK=' + json.dumps({'svg': svg, 'names': names, 'options': options, 'geo': geo, 'swatches': swatches, 'ready': ready}, ensure_ascii=False, separators=(',', ':')) + ';\n'
f = HERE / 'parts.js'
if '--check' in sys.argv: sys.exit(0 if f.read_text('utf-8') == out else '앱의 캐릭터 그림이 바뀌었습니다. python web/character/build.py 를 다시 돌리세요.')
f.write_text(out, 'utf-8'); print(len(out) // 1024, 'KB', len(ready), '캐릭터')
