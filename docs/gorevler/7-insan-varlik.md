YALNIZCA şu dosyalar senin: tools/kumas/dok.py, tools/insan/yaz.py (yeni), public/lisanslar.txt (yeni). Önce tools/insan/insan.py, beden.py, giydir.py, dok.mjs dosyalarını oku.

1) tools/kumas/dok.py, simule(): `P=np.c_[R,yon*zz*np.clip(bd/.04,0,1)]` ve hemen altındaki `if not alt and not ASKI: P[:,1]+=.022` satırlarından SONRA şu satırı ekle (bu kanca eksik, kollar bu yüzden bedene sarılmıyor):
    if ZC is not None: P=ZC(P,R,yon,alt)
Başka hiçbir satırı değiştirme.

2) tools/insan/yaz.py: `python -I yaz.py <tools/insan> <ham klasörü> <çıktı.glb>`. insan.py'deki Insan ile ham veriyi okuyup sade bir glTF 2.0 GLB yazar (numpy + pillow + json + struct, başka paket yok):
 - Tüm düğümler (ad, translation, rotation, scale, children) ve tek skin (joints, inverseBindMatrices; s.m['ibm'] ham hâli zaten glTF sütun düzeninde) aynen. Mesh taşıyan düğüm ve kök korunur. Üç ayrı primitive: beden, bas, sac.
 - Öznitelikler: POSITION, NORMAL float32; TEXCOORD_0 float32; JOINTS_0 uint8; WEIGHTS_0 float32 (toplamı 1); indices uint16. Bölünmüş (UV dikişli) noktaların normalini konuma göre ORTALAYIP yumuşat (4 basamağa yuvarlanmış konumla np.unique), sonra normalize et; ham NORMAL yerine bunu yaz.
 - Örtü öznitelikleri: ham klasöründeki ortu-<ad>.npz (g = beden, k = baş noktaları; bool). Kıyafet sırası: bluz, body, uzunkol, fermuarli | palazzo, yuruyus, balon, ispanyol. `_ORTU_UST` ve `_ORTU_ALT` adlı iki VEC4 float32 (0/1). Saç için sıfır. Üç primitive de aynı öznitelik kümesine sahip olsun.
 - Morflar: AK_09_EyeBlinkLeft, AK_10_EyeBlinkRight, AK_44_MouthSmileLeft, AK_45_MouthSmileRight; üç primitive'de de aynı 4 hedef (POSITION float32), mesh.extras.targetNames.
 - Dokular: ham/doku*.webp, 2048'den 1024'e LANCZOS, webp olarak gömülü (renk q86, normal q90, saç RGBA q88 — alfa kanalı korunur). EXT_texture_webp kullan (extensionsUsed + extensionsRequired). Hangi dokunun hangi malzemede olduğu ham.json parca[].malz ve doku listesinden okunur. Malzemeler: metallicFactor 0, roughnessFactor beden .82, bas .62, sac .7; saç alphaMode MASK .5, doubleSided.
 - Beden renk dokusunda atlet bölgesini (beden.py bolge() içindeki 1 numaralı UV kutuları) beyaza yakın yap: gri tonunu koruyup parlaklığı ortalama ~225'e ölçekle, 245'te kırp. Pantolon bölgesi (2) olduğu gibi kalır.
 - Animasyonlar: yalnızca idle, idle_look_around, stroll, walk. Her kanal her 3. anahtarda (son anahtar dahil) seyreltilir, dönüşler normalize edilir ve komşu işaretleri tutarlı yapılır. Klipler −X'e bakıyor: 'Bip01' düğümünün dönüşünü (ve konumunu) Y etrafında +90 derece döndür ki insan +Z'ye baksın (R_y(+90) * q; (x,y,z)→(z,y,−x)). Bip01'in yatay (x,z) konumu 0'a sabitlenir, y kalır.
 - Dosya boyutu, düğüm sayısı, klip adlarını yazdır.

3) public/lisanslar.txt: Türkçe kısa başlık + "3D insan modeli: Microsoft Rocketbox Avatar Library, Copyright (c) 2020 Microsoft Corporation, MIT License" ve "Animasyon dönüşümü: rocketbox-threejs, ch-bas, MIT License", ardından MIT lisansının tam İngilizce metni; ayrıca three.js, GSAP (Standard License), Lenis (MIT), MediaPipe (Apache-2.0), Sofia Sans (OFL 1.1) adları tek satır.
