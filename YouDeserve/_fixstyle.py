import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
# Ensure modal default hidden state includes display none when closed via class toggle interplay
# and make the markup explicit.
old = '<div id="activity-modal" class="fixed inset-0 z-[80] hidden" aria-hidden="true">'
new = '<div id="activity-modal" class="fixed inset-0 z-[80] hidden" aria-hidden="true" style="display:none">'
if old in t:
    pathlib.Path('Dashboard/index.html').write_text(t.replace(old,new,1), encoding='utf-8')
    print('ok')
else:
    print('not found')
