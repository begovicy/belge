"""Generate original, fabricated PDF examples; no real names or records."""
from pathlib import Path
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject,NameObject,DecodedStreamObject
ROOT=Path(__file__).resolve().parents[1]
def generate(path,titles):
    w=PdfWriter()
    for i,title in enumerate(titles):
        page=w.add_blank_page(595,842)
        font=DictionaryObject({NameObject("/Type"):NameObject("/Font"),NameObject("/Subtype"):NameObject("/Type1"),NameObject("/BaseFont"):NameObject("/Helvetica")})
        page[NameObject("/Resources")]=DictionaryObject({NameObject("/Font"):DictionaryObject({NameObject("/F1"):w._add_object(font)})})
        cmd=["0.95 0.96 0.99 rg 0 0 595 842 re f","0.20 0.17 0.48 rg 0 654 595 188 re f",
             "1 1 1 rg BT /F1 13 Tf 40 795 Td (BELGE  /  SAMPLE DOCUMENT) Tj ET",
             f"BT /F1 26 Tf 40 726 Td ({title}) Tj ET",
             "0.21 0.24 0.33 rg BT /F1 13 Tf 40 613 Td (Synthetic demonstration - no personal information.) Tj ET"]
        for j in range(6):
            y=564-j*69
            cmd.append(f"1 1 1 rg 40 {y-32} 515 51 re f")
            cmd.append(f"0.32 0.35 0.48 rg BT /F1 12 Tf 54 {y} Td (Section {j+1:02} / illustrative text) Tj ET")
            cmd.append(f"0.78 0.80 0.87 rg 54 {y-16} {180+j*38} 4 re f")
        cmd.append(f"0.32 0.35 0.48 rg BT /F1 11 Tf 40 36 Td (Sample page {i+1}) Tj ET")
        stream=DecodedStreamObject();stream.set_data("\n".join(cmd).encode("ascii"))
        page[NameObject("/Contents")]=w._add_object(stream)
    with path.open("wb") as f:w.write(f)
if __name__=="__main__":
    folder=ROOT/"examples";folder.mkdir(exist_ok=True)
    generate(folder/"ornek-dosya.pdf",["Document overview","Project notes","Review checklist"])
    generate(folder/"ornek-ek.pdf",["Supporting material","Appendix"])
