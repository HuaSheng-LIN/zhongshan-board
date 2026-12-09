#!/usr/bin/env python3
"""中山分隊勤務看板 建置程式
用法：python3 src/build.py staging   → 產生 staging/index.html、staging/m/（測試版）
      python3 src/build.py prod      → 產生 index.html、m/（正式版）
原始檔：src/src.html（<!--XLSX--> 會換成 src/xlsx.full.min.js；__BUILD__ 換成內容雜湊，供自動更新判斷）
"""
import sys,os,json,hashlib
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=os.path.join(R,'src')
src=open(os.path.join(S,'src.html'),encoding='utf-8').read()
lib=open(os.path.join(S,'xlsx.full.min.js'),encoding='utf-8').read()
out=src.replace('<!--XLSX-->','<script>\n'+lib+'\n</script>',1)
build=hashlib.sha256(src.encode('utf-8')).hexdigest()[:12]
out=out.replace('content="__BUILD__"','content="'+build+'"',1)
ICONS=['href="favicon.svg"','href="icon-192.png"','href="icon-180.png"']
def up(html,pre):
    for h in ICONS:html=html.replace(h,h.replace('href="','href="'+pre),1)
    return html
def mobile_page(html,pre):
    html=up(html,pre)
    return html.replace('<meta name="theme-color" content="#d62828">',
      '<meta name="theme-color" content="#0b1220">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="中山看板">\n',1)
def manifest(name,short,pre):
    return json.dumps({"name":name,"short_name":short,"start_url":"./","scope":"./","display":"standalone","background_color":"#0b1220","theme_color":"#0b1220",
      "icons":[{"src":pre+"icon-192.png","sizes":"192x192","type":"image/png"},{"src":pre+"icon-512.png","sizes":"512x512","type":"image/png"}]},ensure_ascii=False,indent=2)
def w(p,t):
    os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w',encoding='utf-8').write(t)
mode=(sys.argv[1:] or ['staging'])[0]
if mode=='staging':
    st=up(out,'../').replace('<link rel="manifest" href="manifest.webmanifest">\n','',1)
    w(os.path.join(R,'staging/index.html'),st)
    w(os.path.join(R,'staging/m/index.html'),mobile_page(out,'../../'))
    w(os.path.join(R,'staging/m/manifest.webmanifest'),manifest('【測試】中山分隊勤務看板（行動版）','測試看板','../../'))
elif mode=='prod':
    w(os.path.join(R,'index.html'),out)
    w(os.path.join(R,'m/index.html'),mobile_page(out,'../'))
    w(os.path.join(R,'m/manifest.webmanifest'),manifest('中山分隊勤務看板（行動版）','中山看板','../'))
else:sys.exit('用法：build.py staging|prod')
print('built',mode,build)
