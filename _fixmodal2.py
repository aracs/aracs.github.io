import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
start = t.find('  <!-- ==================== ACTIVITY LOG MODAL ==================== -->')
end = t.find('</body>')
modal = t[start:end]
t2 = t[:start] + t[end:]
marker = "    <script>\n        (function () {"
idx = t2.find(marker)
assert idx != -1
t2 = t2[:idx] + modal + "\n" + t2[idx:]
pathlib.Path('Dashboard/index.html').write_text(t2, encoding='utf-8')
print('moved')
