"""Belge single-user loopback server. Not a production web service."""
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit,unquote
import argparse
import json
import secrets
import sys
import webbrowser
from engine import Workspace,MAX_FILE

ROOT=Path(__file__).resolve().parent
class Server(HTTPServer):
    def __init__(self,addr):
        super().__init__(addr,Handler)
        self.workspace=Workspace();self.token=secrets.token_hex(32)
class Handler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup();self.connection.settimeout(15)
    def log_message(self,*args):pass
    def send(self,data,kind,code=200,download=False):
        self.send_response(code)
        self.send_header("Content-Type",kind)
        self.send_header("Content-Length",str(len(data)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        if download:self.send_header("Content-Disposition",'attachment; filename="belge.pdf"')
        try:self.end_headers();self.wfile.write(data)
        except (ConnectionError,TimeoutError):pass
    def obj(self,data,code=200):self.send(json.dumps(data,ensure_ascii=False).encode(),"application/json; charset=utf-8",code)
    def host(self):return f"127.0.0.1:{self.server.server_port}"
    def do_GET(self):
        if self.headers.get("Host")!=self.host():self.obj({"error":"Geçersiz adres."},403);return
        path=urlsplit(self.path).path
        static={"/":("index.html","text/html; charset=utf-8"),"/app.js":("app.js","text/javascript; charset=utf-8"),"/range.js":("range.js","text/javascript; charset=utf-8"),"/style.css":("style.css","text/css; charset=utf-8")}
        if path in static:
            name,kind=static[path];data=(ROOT/name).read_bytes()
            if path=="/":data=data.replace(b"SESSION_TOKEN",self.server.token.encode())
            self.send(data,kind);return
        if path in ("/sample/ornek-dosya.pdf","/sample/ornek-ek.pdf"):
            self.send((ROOT/"examples"/path.split("/")[-1]).read_bytes(),"application/pdf");return
        parts=path.split("/")
        if len(parts)==5 and parts[1]=="preview" and parts[4] in ("small","large","detail"):
            try:self.send(self.server.workspace.preview(parts[2],int(parts[3]),parts[4]=="large",parts[4]=="detail"),"image/png")
            except Exception:self.obj({"error":"Sayfa önizlenemedi."},400)
            return
        self.obj({"error":"Bulunamadı."},404)
    def do_POST(self):
        if self.headers.get("Host")!=self.host() or self.headers.get("Origin")!="http://"+self.host() or not secrets.compare_digest(self.headers.get("X-Belge-Token",""),self.server.token):
            self.obj({"error":"Geçersiz oturum."},403);return
        path=self.path
        if path not in ("/api/add","/api/export","/api/clear","/api/list"):self.obj({"error":"Bulunamadı."},404);return
        try:
            n=int(self.headers.get("Content-Length","-1"))
            limit=MAX_FILE if path=="/api/add" else 65536
            if self.headers.get("Transfer-Encoding") or not 0<=n<=limit:raise ValueError("İstek boyutu geçersiz.")
            raw=self.rfile.read(n)
            if len(raw)!=n:raise ValueError("Eksik istek.")
            if path=="/api/add":
                if self.headers.get_content_type()!="application/pdf":raise ValueError("PDF dosyası seçin.")
                self.obj(self.server.workspace.add(raw,unquote(self.headers.get("X-Belge-Name",""))))
            elif path=="/api/export":
                if self.headers.get_content_type()!="application/json":raise ValueError("Geçersiz sayfa planı.")
                self.send(self.server.workspace.export(json.loads(raw)),"application/pdf",download=True)
            elif path=="/api/list":
                self.obj([{"id":s.id,"name":s.name,"pages":s.count,"bytes":len(s.raw),"sha256":s.digest} for s in self.server.workspace.docs.values()])
            else:
                self.server.workspace.clear();self.obj({"ok":True})
        except (ValueError,KeyError,TypeError) as exc:self.obj({"error":str(exc)[:240]},400)
        except Exception:self.obj({"error":"PDF işlenemedi. Geçerli, standart bir PDF deneyin."},400)
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--port",type=int,default=8792);p.add_argument("--no-browser",action="store_true");a=p.parse_args()
    with Server(("127.0.0.1",a.port)) as server:
        url=f"http://127.0.0.1:{server.server_port}/";print(url,flush=True)
        if not a.no_browser:webbrowser.open(url)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
if __name__=="__main__":main()
