"""Kanal görsellerini siteye hazırla: python -I urun-gorsel.py <foto klasörü> <liste.json> <çıktı>"""
import sys,json,os
from PIL import Image
kaynak,liste,cikti=sys.argv[1:4]; olcu={}
for ad,f in json.load(open(liste,encoding='utf8')):
    i=Image.open(f'{kaynak}/{ad}.jpg').convert('RGB'); i.save(f'{cikti}/{f}.webp',quality=90,method=6); olcu[f]=i.size
    k=i.copy(); k.thumbnail((420,480),Image.LANCZOS); k.save(f'{cikti}/{f}-k.webp',quality=82,method=6)
json.dump(olcu,open(f'{cikti}/olcu.json','w')); print(len(olcu),sum(os.path.getsize(f'{cikti}/{x}') for x in os.listdir(cikti))//1024,'KB')
