"""Ham Rocketbox insan verisini sade bir glTF 2.0 GLB olarak yazar.
python -I yaz.py <tools/insan> <ham klasörü> <çıktı.glb>
"""
import io
import json
import os
import struct
import sys

sys.path.insert(0, sys.argv[1])

import numpy as np
from PIL import Image
from insan import Insan
from beden import bolge

MORF = (
    'AK_09_EyeBlinkLeft',
    'AK_10_EyeBlinkRight',
    'AK_44_MouthSmileLeft',
    'AK_45_MouthSmileRight',
)
UST = ('bluz', 'body', 'uzunkol', 'fermuarli')
ALT = ('palazzo', 'yuruyus', 'balon', 'ispanyol')
KLIPLER = ('idle', 'idle_look_around', 'stroll', 'walk')
PARCA_AD = ('beden', 'bas', 'sac')
ROUGHNESS = (0.82, 0.62, 0.7)
LANCZOS = getattr(Image, 'Resampling', Image).LANCZOS


def yumusak_normal(P, N):
    """UV dikişlerinde bölünmüş noktaların normalini konuma göre ortalayıp normalize eder."""
    nlen = np.linalg.norm(N, axis=1, keepdims=True)
    Nu = np.where(nlen > 1e-12, N / np.where(nlen > 1e-12, nlen, 1.0), 0.0)
    _, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True)
    inv = inv.ravel()
    toplam = np.zeros((int(inv.max()) + 1, 3), dtype=np.float64)
    np.add.at(toplam, inv, Nu)
    out = toplam[inv]
    olen = np.linalg.norm(out, axis=1, keepdims=True)
    return np.where(olen > 1e-12, out / np.where(olen > 1e-12, olen, 1.0), Nu)


def atlet_beyazlat(im):
    """Beden renk dokusunda atlet bölgesini (bolge == 1) gri tonunu koruyarak ~225'e ölçekler."""
    arr = np.array(im.convert('RGB'), dtype=np.float32)
    H, W = arr.shape[:2]
    u = (np.arange(W, dtype=np.float64) + 0.5) / W
    v = (np.arange(H, dtype=np.float64) + 0.5) / H
    uu, vv = np.meshgrid(u, v)
    uv = np.stack([uu.ravel(), vv.ravel()], axis=1)
    mask = (bolge(uv) == 1).reshape(H, W)
    if mask.any():
        pix = arr[mask]
        gray = 0.299 * pix[:, 0] + 0.587 * pix[:, 1] + 0.114 * pix[:, 2]
        ort = float(gray.mean())
        if ort > 1e-3:
            scaled = np.clip(gray * (225.0 / ort), 0.0, 245.0)
        else:
            scaled = np.full_like(gray, 225.0, dtype=np.float32)
        arr[mask] = scaled[:, None]
    return Image.fromarray(np.clip(np.round(arr), 0, 255).astype(np.uint8), mode='RGB')


def doku_isle(yol, renk=True, sac=False, beden_renk=False):
    """Dokuyu en çok 1024'e LANCZOS ile küçültür ve WebP baytlarını döndürür."""
    with Image.open(yol) as im:
        if sac and renk:
            im = im.convert('RGBA')
            kalite = 88
        else:
            im = im.convert('RGB')
            kalite = 86 if renk else 90
        if beden_renk:
            im = atlet_beyazlat(im)
        if im.width > 1024 or im.height > 1024:
            im = im.resize((min(1024, im.width), min(1024, im.height)), LANCZOS)
        out = io.BytesIO()
        im.save(out, format='WEBP', quality=kalite)
        return out.getvalue()


def main():
    ham = sys.argv[2]
    cikti = sys.argv[3]
    I = Insan(ham)

    buf = bytearray()
    buffer_views = []
    accessors = []
    images = []
    textures = []
    materials = []

    def ekle_bayt(data, target=None):
        ofs = len(buf)
        buf.extend(data)
        pad = (-len(buf)) % 4
        if pad:
            buf.extend(b'\0' * pad)
        bv = {'buffer': 0, 'byteOffset': ofs, 'byteLength': len(data)}
        if target is not None:
            bv['target'] = target
        buffer_views.append(bv)
        return len(buffer_views) - 1

    def ekle_dizi(arr, comp_type, acc_type, target=None, minmax=False):
        a = np.ascontiguousarray(arr)
        bv_idx = ekle_bayt(a.tobytes(), target=target)
        acc = {
            'bufferView': bv_idx,
            'componentType': comp_type,
            'count': int(a.size if acc_type == 'SCALAR' else len(a)),
            'type': acc_type,
        }
        if minmax:
            if acc_type == 'SCALAR':
                acc['min'] = [float(a.min())]
                acc['max'] = [float(a.max())]
            else:
                acc['min'] = [float(x) for x in a.min(axis=0)]
                acc['max'] = [float(x) for x in a.max(axis=0)]
        accessors.append(acc)
        return len(accessors) - 1

    def ekle_doku(ham_doku_idx, renk=True, sac=False, beden_renk=False):
        kaynak = I.m['doku'][ham_doku_idx]
        yol = os.path.join(ham, f'doku{kaynak}.webp')
        veri = doku_isle(yol, renk=renk, sac=sac, beden_renk=beden_renk)
        bv_idx = ekle_bayt(veri, target=None)
        images.append({'bufferView': bv_idx, 'mimeType': 'image/webp'})
        textures.append({
            'sampler': 0,
            'extensions': {'EXT_texture_webp': {'source': len(images) - 1}},
        })
        return len(textures) - 1

    # Örtü maskelerini yükle
    ortu_ust_g = []
    ortu_ust_k = []
    for ad in UST:
        z = np.load(os.path.join(ham, f'ortu-{ad}.npz'))
        ortu_ust_g.append(z['g'].astype(np.float32))
        ortu_ust_k.append(z['k'].astype(np.float32))
    ortu_alt_g = []
    ortu_alt_k = []
    for ad in ALT:
        z = np.load(os.path.join(ham, f'ortu-{ad}.npz'))
        ortu_alt_g.append(z['g'].astype(np.float32))
        ortu_alt_k.append(z['k'].astype(np.float32))

    ortu_ust_parca = [
        np.stack(ortu_ust_g, axis=1).astype('<f4'),
        np.stack(ortu_ust_k, axis=1).astype('<f4'),
        np.zeros((len(I.par[2]['P']), 4), dtype='<f4'),
    ]
    ortu_alt_parca = [
        np.stack(ortu_alt_g, axis=1).astype('<f4'),
        np.stack(ortu_alt_k, axis=1).astype('<f4'),
        np.zeros((len(I.par[2]['P']), 4), dtype='<f4'),
    ]

    # Primitives & Materials
    primitives = []
    for pi in range(3):
        p = I.par[pi]
        mp = I.m['parca'][pi]
        malz_ham = mp['malz']
        sac = (pi == 2)
        beden = (pi == 0)

        pbr = {
            'metallicFactor': 0.0,
            'roughnessFactor': ROUGHNESS[pi],
        }
        bct = malz_ham.get('pbrMetallicRoughness', {}).get('baseColorTexture')
        if bct is not None and 'index' in bct:
            tex_idx = ekle_doku(bct['index'], renk=True, sac=sac, beden_renk=beden)
            pbr['baseColorTexture'] = {'index': tex_idx}

        mat = {
            'name': PARCA_AD[pi],
            'pbrMetallicRoughness': pbr,
        }
        nt = malz_ham.get('normalTexture')
        if nt is not None and 'index' in nt:
            ntex_idx = ekle_doku(nt['index'], renk=False, sac=False, beden_renk=False)
            nt_out = {'index': ntex_idx}
            if 'scale' in nt:
                nt_out['scale'] = float(nt['scale'])
            mat['normalTexture'] = nt_out
        if sac:
            mat['alphaMode'] = 'MASK'
            mat['alphaCutoff'] = 0.5
            mat['doubleSided'] = True
        materials.append(mat)

        P = p['P'].astype('<f4')
        N = yumusak_normal(p['P'], p['N']).astype('<f4')
        U = p['U'].astype('<f4')
        J = p['J'].astype('u1')
        W = p['W'].astype(np.float64)
        wsum = W.sum(axis=1, keepdims=True)
        W = np.where(wsum > 1e-9, W / np.where(wsum > 1e-9, wsum, 1.0), np.array([[1.0, 0.0, 0.0, 0.0]]))
        W = W.astype('<f4')
        F = p['F'].ravel().astype('<u2')

        attrs = {
            'POSITION': ekle_dizi(P, 5126, 'VEC3', target=34962, minmax=True),
            'NORMAL': ekle_dizi(N, 5126, 'VEC3', target=34962),
            'TEXCOORD_0': ekle_dizi(U, 5126, 'VEC2', target=34962),
            'JOINTS_0': ekle_dizi(J, 5121, 'VEC4', target=34962),
            'WEIGHTS_0': ekle_dizi(W, 5126, 'VEC4', target=34962),
            '_ORTU_UST': ekle_dizi(ortu_ust_parca[pi], 5126, 'VEC4', target=34962),
            '_ORTU_ALT': ekle_dizi(ortu_alt_parca[pi], 5126, 'VEC4', target=34962),
        }
        idx_acc = ekle_dizi(F, 5123, 'SCALAR', target=34963)

        targets = []
        for m_ad in MORF:
            dm = I.al(mp['morf'][m_ad]).astype('<f4')
            targets.append({'POSITION': ekle_dizi(dm, 5126, 'VEC3', target=34962, minmax=True)})

        primitives.append({
            'attributes': attrs,
            'indices': idx_acc,
            'material': pi,
            'targets': targets,
        })

    meshes = [{
        'name': 'insan',
        'primitives': primitives,
        'weights': [0.0] * len(MORF),
        'extras': {'targetNames': list(MORF)},
    }]

    # Skin (s.m['ibm'] ham hali zaten glTF sutun duzeninde)
    ibm_raw = I.al(I.m['ibm']).astype('<f4')
    ibm_acc = ekle_dizi(ibm_raw, 5126, 'MAT4', target=None)
    skins = [{
        'joints': list(I.m['eklem']),
        'inverseBindMatrices': ibm_acc,
    }]

    # Nodes
    nodes = []
    for d in I.d:
        nd = {}
        if d.get('ad') is not None:
            nd['name'] = d['ad']
        nd['translation'] = [float(x) for x in d['t']]
        nd['rotation'] = [float(x) for x in d['r']]
        nd['scale'] = [float(x) for x in d['s']]
        if d.get('c'):
            nd['children'] = list(d['c'])
        if d.get('mesh') is not None:
            nd['mesh'] = int(d['mesh'])
            nd['skin'] = 0
        nodes.append(nd)

    # Animations
    animations = []
    klip_adlari = []
    s_half = np.sqrt(0.5)
    for klip_ad in KLIPLER:
        kanallar = I.m['anim'].get(klip_ad)
        if not kanallar:
            continue
        channels = []
        samplers = []
        t_cache = {}
        for k in kanallar:
            ni = I.ix.get(k['dugum'])
            if ni is None:
                continue
            yol = k['yol']
            T = I.al(k['t'])
            V = I.al(k['v'])
            if len(T) == 0:
                continue

            sec = list(range(0, len(T), 3))
            if sec[-1] != len(T) - 1:
                sec.append(len(T) - 1)
            T = T[sec].astype('<f4')
            V = V[sec].astype(np.float64)

            if k['dugum'] == 'Bip01':
                if yol == 'rotation':
                    qx, qy, qz, qw = V[:, 0], V[:, 1], V[:, 2], V[:, 3]
                    V = np.stack([
                        s_half * (qx + qz),
                        s_half * (qy + qw),
                        s_half * (qz - qx),
                        s_half * (qw - qy),
                    ], axis=1)
                elif yol == 'translation':
                    V = np.stack([V[:, 2], V[:, 1], -V[:, 0]], axis=1)
                    V[:, 0] = 0.0
                    V[:, 2] = 0.0

            if yol == 'rotation':
                nrm = np.linalg.norm(V, axis=1, keepdims=True)
                V = np.where(nrm > 1e-12, V / np.where(nrm > 1e-12, nrm, 1.0), np.array([[0.0, 0.0, 0.0, 1.0]]))
                for i in range(1, len(V)):
                    if float(np.dot(V[i - 1], V[i])) < 0.0:
                        V[i] = -V[i]
                v_type = 'VEC4'
            else:
                v_type = 'VEC3'

            t_key = T.tobytes()
            in_acc = t_cache.get(t_key)
            if in_acc is None:
                in_acc = ekle_dizi(T, 5126, 'SCALAR', target=None, minmax=True)
                t_cache[t_key] = in_acc
            out_acc = ekle_dizi(V.astype('<f4'), 5126, v_type, target=None)

            samp_idx = len(samplers)
            samplers.append({
                'input': in_acc,
                'interpolation': k.get('ara', 'LINEAR'),
                'output': out_acc,
            })
            channels.append({
                'sampler': samp_idx,
                'target': {'node': ni, 'path': yol},
            })

        animations.append({
            'name': klip_ad,
            'channels': channels,
            'samplers': samplers,
        })
        klip_adlari.append(klip_ad)

    gltf = {
        'asset': {'version': '2.0', 'generator': 'ncd-insan'},
        'extensionsUsed': ['EXT_texture_webp'],
        'extensionsRequired': ['EXT_texture_webp'],
        'scene': 0,
        'scenes': [{'nodes': list(I.m['kok'])}],
        'nodes': nodes,
        'skins': skins,
        'meshes': meshes,
        'materials': materials,
        'textures': textures,
        'images': images,
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
        'animations': animations,
        'accessors': accessors,
        'bufferViews': buffer_views,
        'buffers': [{'byteLength': len(buf)}],
    }

    j_bytes = json.dumps(gltf, separators=(',', ':'), ensure_ascii=True).encode('utf-8')
    j_bytes += b' ' * (-len(j_bytes) % 4)
    b_bytes = bytes(buf)
    total = 28 + len(j_bytes) + len(b_bytes)
    glb = (
        struct.pack('<4sII', b'glTF', 2, total)
        + struct.pack('<I4s', len(j_bytes), b'JSON')
        + j_bytes
        + struct.pack('<I4s', len(b_bytes), b'BIN\0')
        + b_bytes
    )

    ust_dir = os.path.dirname(os.path.abspath(cikti))
    if ust_dir:
        os.makedirs(ust_dir, exist_ok=True)
    with open(cikti, 'wb') as f:
        f.write(glb)

    print(f'{cikti}: {len(glb) / 1024:.1f} KB, {len(nodes)} dugum, klipler={klip_adlari}')


if __name__ == '__main__':
    main()
