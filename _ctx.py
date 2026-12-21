import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
idx = t.find('id="activity-modal"')
# show context around it (what parent)
start = max(0, idx-200)
print(t[start:idx+200])
