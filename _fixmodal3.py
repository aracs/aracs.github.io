import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
start = t.find('  <!-- ==================== ACTIVITY LOG MODAL ==================== -->')
end = t.find('</body>')
modal = t[start:end]
t2 = t[:start] + t[end:]
# insert before the main script (the 4th/last script block)
marker = "    <script>"
# find the one that is followed by the IIFE
pos = t2.find(marker + "\n        (function () {")
if pos == -1:
    # try CRLF
    pos = t2.find(marker + "\r\n        (function () {")
print('pos', pos)
if pos == -1:
    # fallback: insert before last <script>
    pos = t2.rfind("    <script>")
    print('fallback pos', pos)
t2 = t2[:pos] + modal + "\n" + t2[pos:]
pathlib.Path('Dashboard/index.html').write_text(t2, encoding='utf-8')
print('moved')
