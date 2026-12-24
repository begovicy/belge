"""Local, bounded PDF assembly and thumbnail rendering."""
from dataclasses import dataclass
from contextlib import closing
from collections import OrderedDict
from io import BytesIO
import hashlib
import math
import secrets
from pypdf import PdfReader, PdfWriter
import pypdfium2 as pdfium

MAX_FILE=32*1024**2
MAX_TOTAL=64*1024**2
MAX_PAGES=200
MAX_DOCS=12
MAX_EXPORT=64*1024**2

@dataclass
class Source:
    id:str
    name:str
    raw:bytes
    count:int
    digest:str

class Workspace:
    def __init__(self):
        self.docs={}
        self.preview_cache=OrderedDict()
        self.cache_bytes=0
    def clear(self):
        self.docs.clear();self.preview_cache.clear();self.cache_bytes=0
    def add(self,raw,name):
        if len(self.docs)>=MAX_DOCS or not 1<=len(raw)<=MAX_FILE or len(raw)+sum(len(s.raw) for s in self.docs.values())>MAX_TOTAL:
            raise ValueError("Dosya veya çalışma alanı boyut sınırı aşıldı.")
        if not isinstance(name,str) or not 1<=len(name)<=160 or any(ord(c)<32 for c in name):
            raise ValueError("Geçersiz dosya adı.")
        if not raw.startswith(b"%PDF-"):raise ValueError("PDF başlığı bulunamadı.")
        reader=PdfReader(BytesIO(raw),strict=True)
        if reader.is_encrypted:raise ValueError("Şifreli PDF desteklenmiyor.")
        if reader.trailer["/Root"].get("/AcroForm"):raise ValueError("Etkileşimli form veya imza içeren PDF desteklenmiyor.")
        n=len(reader.pages)
        if not 1<=n<=MAX_PAGES or n+sum(s.count for s in self.docs.values())>MAX_PAGES:
            raise ValueError("Çalışma alanı en fazla 200 kaynak sayfa içerebilir.")
        # PDFium is used independently for display; reject incompatible counts.
        with pdfium.PdfDocument(raw) as doc:
            if len(doc)!=n:raise ValueError("PDF sayfa sayısı tutarsız.")
        source=Source(secrets.token_hex(16),name,raw,n,hashlib.sha256(raw).hexdigest())
        self.docs[source.id]=source
        return {"id":source.id,"name":name,"pages":n,"bytes":len(raw),"sha256":source.digest}
    def preview(self,id,index,large=False,detail=False):
        src=self.docs[id]
        if not 0<=index<src.count:raise ValueError("Geçersiz sayfa.")
        target=2400 if detail else 1200 if large else 360
        key=(id,index,target)
        if key in self.preview_cache:
            self.preview_cache.move_to_end(key);return self.preview_cache[key]
        with pdfium.PdfDocument(src.raw) as doc:
            with closing(doc[index]) as page:
                w,h=page.get_size()
                if not all(math.isfinite(v) and 0<v<=14400 for v in (w,h)):raise ValueError("Sayfa boyutu desteklenmiyor.")
                scale=min(target/max(w,h),5.0 if detail else 2.5)
                with closing(page.render(scale=scale,draw_annots=False)) as bmp:
                    im=bmp.to_pil().convert("RGB")
                    out=BytesIO();im.save(out,format="PNG")
                    data=out.getvalue()
                    if len(data)<=24*1024**2:
                        self.preview_cache[key]=data;self.cache_bytes+=len(data)
                        while self.cache_bytes>24*1024**2 or len(self.preview_cache)>256:
                            _,old=self.preview_cache.popitem(last=False);self.cache_bytes-=len(old)
                    return data
    def export(self,plan):
        if not isinstance(plan,list) or not 1<=len(plan)<=MAX_PAGES:raise ValueError("1–200 çıktı sayfası gerekli.")
        readers={};writer=PdfWriter()
        for item in plan:
            if not isinstance(item,dict) or set(item)!={"id","page","rotation"}:raise ValueError("Geçersiz sayfa planı.")
            id,index,rotation=item["id"],item["page"],item["rotation"]
            if not isinstance(id,str) or id not in self.docs or type(index) is not int or not 0<=index<self.docs[id].count or type(rotation) is not int or rotation not in (0,90,180,270):
                raise ValueError("Geçersiz sayfa veya döndürme.")
            if id not in readers:readers[id]=PdfReader(BytesIO(self.docs[id].raw),strict=True)
            page=writer.add_page(readers[id].pages[index],excluded_keys=("/Annots","/AA","/B","/Metadata","/PieceInfo"))
            if rotation:page.rotate(rotation)
        writer.add_metadata({"/Producer":"Belge"})
        out=BytesIO();writer.write(out);data=out.getvalue()
        if len(data)>MAX_EXPORT:raise ValueError("Çıktı 64 MiB sınırını aşıyor.")
        check=PdfReader(BytesIO(data),strict=True)
        if len(check.pages)!=len(plan):raise ValueError("Çıktı doğrulaması başarısız.")
        return data
