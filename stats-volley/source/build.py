# construit ../index.html (version GitHub Pages) à partir de app.html et git.js
import pathlib
d=pathlib.Path(__file__).parent
app=(d/'app.html').read_text(encoding='utf8')
mark='<meta name="claude:viewport-fit-sides" content="cover">'
assert app.count(mark)==1
app=app.replace(mark,mark+'\n<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" type="image/png" href="icon-180.png"><meta name="theme-color" content="#14213d"><meta name="apple-mobile-web-app-title" content="Stats Volley"><meta name="apple-mobile-web-app-capable" content="yes">')
head='<!doctype html>\n<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}[hidden]{display:none!important}</style></head><body>\n'
(d.parent/'index.html').write_text(head+app+'<script>\n'+(d/'git.js').read_text(encoding='utf8')+'</script>\n</body></html>\n',encoding='utf8')
