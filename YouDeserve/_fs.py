import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
# find script tags
for i,line in enumerate(t.splitlines(),1):
    if '<script>' in line or '</script>' in line or 'function () {' in line[:80]:
        print(i, line[:120])
