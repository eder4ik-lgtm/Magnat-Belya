from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
import webbrowser,sys
from unpack import unpack
unpack()
root=Path(__file__).parent.resolve()/'site'
class Site(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(root),**kw)
 def log_message(self,*args):pass
 def send_head(self):
  path=urlsplit(self.path).path
  if path.split('/')[1] in ('builder','catalog','sets','cart','checkout','product','favorites','thanks'):self.path='/index.html'
  if not Path(self.translate_path(self.path)).resolve().is_relative_to(root):return self.send_error(404)
  return super().send_head()
 def list_directory(self,path):return self.send_error(404)
 def guess_type(self,path):
  return 'text/javascript' if path.endswith('.mjs') else super().guess_type(path)
 def end_headers(self):
  if '/linen/' in self.path:self.send_header('Cache-Control','max-age=86400')
  super().end_headers()
url='http://127.0.0.1:8877/'
with ThreadingHTTPServer(('127.0.0.1',8877),Site) as server:
 print(url)
 if '--quiet' not in sys.argv:webbrowser.open(url)
 server.serve_forever()
