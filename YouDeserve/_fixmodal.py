import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
# extract modal block
start = t.find('  <!-- ==================== ACTIVITY LOG MODAL ==================== -->')
end = t.find('</body>')
if start == -1 or end == -1:
    print('NOT FOUND', start, end)
    raise SystemExit(1)
modal = t[start:end]
# remove from end
t2 = t[:start] + t[end:]
# insert before the main script (the big one)
marker = "    <script>\n        (function () {"
idx = t2.find(marker)
if idx == -1:
    print('SCRIPT MARKER NOT FOUND')
    raise SystemExit(1)
t2 = t2[:idx] + modal + "\n" + t2[idx:]
pathlib.Path('Dashboard/index.html').write_text(t2, encoding='utf-8')
print('moved modal before script')
