import sys,unittest
from pathlib import Path
from io import BytesIO
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from engine import Workspace
from pypdf import PdfReader,PdfWriter
from PIL import Image
class Tests(unittest.TestCase):
    def setUp(self):
        self.w=Workspace()
        self.a=(ROOT/"examples/ornek-dosya.pdf").read_bytes()
        self.b=(ROOT/"examples/ornek-ek.pdf").read_bytes()
        self.x=self.w.add(self.a,"örnek.pdf")
        self.y=self.w.add(self.b,"ek.pdf")
    def test_merge_reorder_duplicate_rotate(self):
        plan=[{"id":self.y["id"],"page":1,"rotation":90},{"id":self.x["id"],"page":0,"rotation":0},{"id":self.y["id"],"page":1,"rotation":270}]
        r=PdfReader(BytesIO(self.w.export(plan)))
        self.assertEqual(len(r.pages),3)
        self.assertEqual([p.rotation for p in r.pages],[90,0,270])
        self.assertIn("Appendix",r.pages[0].extract_text())
        self.assertIn("Document overview",r.pages[1].extract_text())
        self.assertEqual(self.w.docs[self.y["id"]].raw,self.b)
    def test_render_actual_page(self):
        img=Image.open(BytesIO(self.w.preview(self.x["id"],0)))
        self.assertEqual(max(img.size),360)
        self.assertGreater(len(img.getcolors(1000000)),8)
    def test_detail_render_and_bounded_cache(self):
        low=self.w.preview(self.x["id"],0,True)
        hi=self.w.preview(self.x["id"],0,False,True)
        with Image.open(BytesIO(low)) as a,Image.open(BytesIO(hi)) as b:
            self.assertEqual(max(a.size),1200)
            self.assertEqual(max(b.size),2400)
        self.assertIs(hi,self.w.preview(self.x["id"],0,False,True))
        self.assertLessEqual(self.w.cache_bytes,24*1024**2)
        self.w.clear()
        self.assertFalse(self.w.docs)
        self.assertFalse(self.w.preview_cache)
        self.assertEqual(self.w.cache_bytes,0)
    def test_invalid_plan(self):
        for plan in ([],[{"id":self.x["id"],"page":3,"rotation":0}],[{"id":"unknown","page":0,"rotation":0}],[{"id":self.x["id"],"page":True,"rotation":0}],[{"id":self.x["id"],"page":0,"rotation":45}]):
            with self.assertRaises(ValueError):self.w.export(plan)
    def test_invalid_file(self):
        with self.assertRaises(ValueError):self.w.add(b"not pdf","x.pdf")
    def test_encrypted_file(self):
        w=PdfWriter();w.add_blank_page(100,100);w.encrypt("example");b=BytesIO();w.write(b)
        with self.assertRaises(ValueError):self.w.add(b.getvalue(),"encrypted.pdf")
    def test_limit(self):
        for i in range(10):self.w.add(self.a,f"{i}.pdf")
        with self.assertRaises(ValueError):self.w.add(self.a,"too-many.pdf")
if __name__=="__main__":unittest.main(verbosity=2)
