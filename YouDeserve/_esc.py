import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
old = """                document.addEventListener('keydown', (e) => {
                    if (e.key !== 'Escape') return;
                    closeDrawer();
                    closeAdd();
                    closeDel();
                });"""
new = """                document.addEventListener('keydown', (e) => {
                    if (e.key !== 'Escape') return;
                    closeActivityModal();
                    closeDrawer();
                    closeAdd();
                    closeDel();
                });"""
if old in t:
    t = t.replace(old, new)
    pathlib.Path('Dashboard/index.html').write_text(t, encoding='utf-8')
    print('patched')
else:
    print('not found')
