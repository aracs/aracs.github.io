import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
# show loadActivityLogs
s = t.find('async function loadActivityLogs()')
e = t.find('function openActivityModal()')
print(t[s:e])
