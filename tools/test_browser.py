"""Exercise the real local application with fabricated source PDFs."""
import sys,threading
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
from pypdf import PdfReader
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from server import Server
def main():
    with Server(("127.0.0.1",0)) as srv:
        worker=threading.Thread(target=srv.serve_forever,daemon=True);worker.start()
        try:
            with sync_playwright() as p:
                chrome=Path("C:/Program Files/Google/Chrome/Application/chrome.exe")
                b=p.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,headless=True)
                page=b.new_page(viewport={"width":1440,"height":1000},accept_downloads=True)
                errors=[];page.on("pageerror",lambda e:errors.append(str(e)));page.on("dialog",lambda d:d.accept())
                frames=[]
                def capture():
                    page.wait_for_timeout(200)
                    frames.append(Image.open(BytesIO(page.screenshot())).convert("RGB").resize((960,667)))
                base=f"http://127.0.0.1:{srv.server_port}"
                page.goto(base);expect(page.locator("#export")).to_be_disabled()
                page.click("#sample");expect(page.locator(".tile")).to_have_count(5)
                expect(page.locator("#status")).to_have_text("Kurgusal örnek belgeler açıldı.")
                for img in page.locator(".thumb img").all():
                    expect(img).to_be_visible()
                    assert img.evaluate("(i)=>i.complete&&i.naturalWidth>0")
                capture()
                page.locator(".tile").nth(4).click()
                page.click("#left")
                capture()
                page.click("#rotate")
                expect(page.locator("#angle")).to_have_text("90°")
                capture()
                page.click("#duplicate")
                expect(page.locator("#count")).to_have_text("6")
                page.click("#rotate")
                expect(page.locator("#angle")).to_have_text("180°")
                page.click("#undo")
                expect(page.locator("#angle")).to_have_text("90°")
                capture()
                page.click("#remove")
                expect(page.locator("#count")).to_have_text("5")
                page.click("#undo")
                expect(page.locator("#count")).to_have_text("6")
                page.locator(".tile").nth(3).click()
                expect(page.locator("#large")).to_be_visible()
                page.wait_for_timeout(200)
                page.screenshot(path=str(ROOT/"docs/workspace.png"),full_page=True)
                with page.expect_download() as dl:page.click("#export")
                pdf=PdfReader(BytesIO(Path(dl.value.path()).read_bytes()))
                assert len(pdf.pages)==6
                assert pdf.pages[3].rotation==90 and pdf.pages[4].rotation==90
                assert "Appendix" in pdf.pages[3].extract_text()
                assert "Supporting material" in pdf.pages[5].extract_text()
                capture()
                frames[0].save(ROOT/"docs/demo.gif",save_all=True,append_images=frames[1:],duration=1300,loop=0)
                page.set_viewport_size({"width":390,"height":844})
                assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth")
                page.screenshot(path=str(ROOT/"docs/mobile.png"),full_page=True)
                page.click("#clear");expect(page.locator("#count")).to_have_text("0")
                page.locator("#files").set_input_files(str(ROOT/"examples/ornek-dosya.pdf"))
                expect(page.locator("#count")).to_have_text("3")
                page.reload();expect(page.locator("#count")).to_have_text("3")
                assert not errors,errors
                b.close()
        finally:srv.shutdown();worker.join()
    print("Browser: actual page thumbnails, order, rotation, duplicate, undo, PDF download, mobile layout, clear and upload passed.")
if __name__=="__main__":main()
