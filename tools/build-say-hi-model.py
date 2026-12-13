#!/usr/bin/env python3
"""
build-say-hi-model.py - turns source/say-hi.glb into models/say-hi.glb (the file the 3D footer fetches when it nears the screen).

Run it whenever you change the model:   python3 tools/build-say-hi-model.py
Needs Python 3 and numpy (pip install numpy). Nothing else. The result is byte-identical on every run.

Same treatment as build-hero-model.py, because the footer reads the file with the hero's own parser (parseGLB in src/hero/hero-3d.js):
  1. order the 5 meshes left to right by their X position in the file (S A Y H I)
  2. make every triangle wind the same way and point outward. A letter can be wholly inside out (I, Y) or MIXED (the H has 10 edges walked the
     same way by both faces and over half its surface facing in), so flipping a whole mesh by its total volume is not enough: faces are oriented
     piece by piece over their shared edges, each piece is then pointed outward (positive signed volume), and vertex normals follow their faces
  3. centre each mesh on its bounding box and scale ALL letters by one factor, so the word keeps the proportions it was modelled with and a
     capital is CAP units tall (the hero's capitals are 0.509: the physics constants are tuned for letters of that size)
  4. keep only POSITION, NORMAL and indices (float32 / uint16), so UVs are dropped. No decimation: every triangle stays (2,352).
The positions of the letters in the word are not stored in the file (the hero parser ignores node transforms): they are the LETTERS table in
hero-3d.js (SAYHI_LETTERS). This script prints the numbers for that table: x offsets of the letter centres, in the reference px the hero uses.
"""
import collections, json, os, struct
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'source', 'say-hi.glb')
OUT = os.path.join(HERE, '..', 'models', 'say-hi.glb')

LETTERS = 'SAYHI'
CAP = 0.509  # height of a flat capital after scaling, in the file's units (the hero's flat letters: 0.509, round ones 0.527)
REF_SCALE = 375  # reference px per world unit, as in hero-3d.js

TY = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}
N = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}


def read_glb(path):
    buf = open(path, 'rb').read()
    jl = struct.unpack_from('<I', buf, 12)[0]
    j = json.loads(buf[20:20 + jl])
    bl = struct.unpack_from('<I', buf, 20 + jl)[0]
    return j, buf[20 + jl + 8: 20 + jl + 8 + bl]


def accessor(j, b, i):
    a = j['accessors'][i]
    v = j['bufferViews'][a['bufferView']]
    dt, n = TY[a['componentType']], N[a['type']]
    if v.get('byteStride') not in (None, n * np.dtype(dt).itemsize):
        raise SystemExit('interleaved buffers are not supported: export without them')
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    arr = np.frombuffer(b, dtype=dt, count=a['count'] * n, offset=off)
    return arr.reshape(a['count'], n) if n > 1 else arr


def orient(pos, idx):
    """Which triangles to flip so the whole mesh winds consistently and points outward.
    Consistent: the two faces on a shared edge walk it in opposite directions (found by flood fill over edges between welded vertices).
    Outward: every connected piece ends with a positive signed volume. Raises if the surface cannot be oriented (a Moebius-like mesh)."""
    key = {}
    wid = np.array([key.setdefault(tuple(q), len(key)) for q in np.round(pos, 5)])
    tri = wid[idx]
    edge = collections.defaultdict(list)  # undirected edge -> [(face, vertex its own direction starts at)]
    for f, t in enumerate(tri):
        for a, c in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            edge[(min(a, c), max(a, c))].append((f, a))
    flip = np.zeros(len(idx), bool)
    seen = np.zeros(len(idx), bool)
    for s0 in range(len(idx)):
        if seen[s0]:
            continue
        piece, stack = [s0], [s0]
        seen[s0] = True
        while stack:
            f = stack.pop()
            t = tri[f]
            for a, c in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                f_start = c if flip[f] else a  # where f's edge starts after its own flip
                for g, g_start in edge[(min(a, c), max(a, c))]:
                    if g == f:
                        continue
                    need = (g_start == f_start)  # g must walk the other way: flip it if it would walk the same way
                    if seen[g]:
                        if flip[g] != need:
                            raise SystemExit('this mesh cannot be oriented consistently (non-orientable surface)')
                    else:
                        flip[g] = need
                        seen[g] = True
                        piece.append(g)
                        stack.append(g)
        fin = np.where(flip[piece][:, None], idx[piece][:, [0, 2, 1]], idx[piece])
        tr = pos[fin]
        if np.einsum('ij,ij->i', tr[:, 0], np.cross(tr[:, 1], tr[:, 2])).sum() < 0:  # inside out as a whole
            flip[piece] = ~flip[piece]
    return flip


def pad4(data, fill=b'\0'):
    return data + fill * (-len(data) % 4)


def main():
    j, b = read_glb(SRC)
    if len(j['nodes']) != len(LETTERS):
        raise SystemExit('expected %d meshes, found %d' % (len(LETTERS), len(j['nodes'])))
    order = sorted(range(len(LETTERS)), key=lambda i: j['nodes'][i].get('translation', [0, 0, 0])[0])  # left to right
    raw = []
    for ni in order:
        node = j['nodes'][ni]
        prim = j['meshes'][node['mesh']]['primitives'][0]
        pos = accessor(j, b, prim['attributes']['POSITION']).astype(np.float64)
        nor = accessor(j, b, prim['attributes']['NORMAL']).astype(np.float64)
        idx = accessor(j, b, prim['indices']).astype(np.uint32).reshape(-1, 3)
        raw.append((node, pos, nor, idx))
    # one factor for the whole word: the capitals (all but the round S) are the same height, the median is that height
    k = CAP / float(np.median([p.max(0)[2] - p.min(0)[2] for _, p, _, _ in raw]))
    parts, report, cx = [], [], []
    for slot, (node, pos, nor, idx) in enumerate(raw):
        flip = orient(pos, idx)
        idx = np.where(flip[:, None], idx[:, [0, 2, 1]], idx)
        face = np.cross(pos[idx][:, 1] - pos[idx][:, 0], pos[idx][:, 2] - pos[idx][:, 0])  # area-weighted face normals, in the new winding
        around = np.zeros_like(pos)
        for corner in range(3):
            np.add.at(around, idx[:, corner], face)
        turned = np.einsum('ij,ij->i', nor, around) < 0  # a vertex normal that points against the faces around it was inside out with them
        nor = np.where(turned[:, None], -nor, nor)
        flipped = int(flip.sum())
        if flipped:
            tri = pos[idx]
            assert np.einsum('ij,ij->i', tri[:, 0], np.cross(tri[:, 1], tri[:, 2])).sum() > 0
        lo, hi = pos.min(0), pos.max(0)
        cx.append(node.get('translation', [0, 0, 0])[0] + (lo[0] + hi[0]) / 2)  # where the letter's centre stood in the word
        pos = (pos - (lo + hi) / 2) * k  # uniform, so normals stay valid
        nor = nor / np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-12)
        parts.append((LETTERS[slot], pos.astype(np.float32), nor.astype(np.float32), idx.astype(np.uint16).reshape(-1)))
        ext = (hi - lo) * k
        report.append('%s <- %-2s tris %4d  size %.3f x %.3f%s' % (LETTERS[slot], node.get('name'), len(idx), ext[0], ext[2], ('  (%d of %d faces flipped, %d normals turned)' % (flipped, len(idx), int(turned.sum()))) if flipped else ''))

    binary, views, accessors, nodes, meshes = b'', [], [], [], []
    for m, (name, pos, nor, idx) in enumerate(parts):
        base = len(accessors)
        for arr, comp, typ, target in ((pos, 5126, 'VEC3', 34962), (nor, 5126, 'VEC3', 34962), (idx, 5123, 'SCALAR', 34963)):
            raw_bytes = pad4(arr.tobytes())
            views.append({'buffer': 0, 'byteOffset': len(binary), 'byteLength': arr.nbytes, 'target': target})
            acc = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': typ}
            if arr is pos:
                acc['min'] = [float(x) for x in pos.min(0)]
                acc['max'] = [float(x) for x in pos.max(0)]
            accessors.append(acc)
            binary += raw_bytes
        meshes.append({'name': name, 'primitives': [{'attributes': {'POSITION': base, 'NORMAL': base + 1}, 'indices': base + 2}]})
        nodes.append({'name': name, 'mesh': m})
    doc = {'asset': {'version': '2.0', 'generator': 'build-say-hi-model.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(LETTERS)))}],
           'nodes': nodes, 'meshes': meshes, 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(binary)}]}
    js = pad4(json.dumps(doc, separators=(',', ':')).encode(), b' ')
    glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binary)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binary), 0x004E4942) + binary
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'wb').write(glb)
    mid = (cx[0] + cx[-1]) / 2  # the word is centred on the middle of its first and last letter, at x = 600 in the 1200 x 900 reference image
    print('\n'.join(report))
    print('scale %.4f   letter centres in reference px (x): %s' % (k, [round(600 + (c - mid) * k * REF_SCALE) for c in cx]))
    print('glb %d bytes -> %s' % (len(glb), os.path.relpath(OUT, os.path.join(HERE, '..'))))


if __name__ == '__main__':
    main()
