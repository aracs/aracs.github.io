import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')

old = """            function openActivityModal() { if (!activityModal) return; activityModal.classList.remove('hidden'); loadActivityLogs(); }
            function closeActivityModal() { if (!activityModal) return; activityModal.classList.add('hidden'); }"""
new = """            function openActivityModal() {
                const modal = document.getElementById('activity-modal');
                if (!modal) { console.error('activity modal not found'); return; }
                modal.classList.remove('hidden');
                modal.style.display = 'block';
                loadActivityLogs();
            }
            function closeActivityModal() {
                const modal = document.getElementById('activity-modal');
                if (!modal) return;
                modal.classList.add('hidden');
                modal.style.display = 'none';
            }"""
if old not in t:
    print('NOT FOUND')
    # try to locate
    import re
    idx = t.find('function openActivityModal()')
    print('idx', idx)
    print(t[idx:idx+200])
    raise SystemExit(1)
t = t.replace(old, new)

# also make sure button works even if initAuth ordering is odd: delegate
old2 = """                const btnActivity = document.getElementById('btn-activity-log');
                if (btnActivity) btnActivity.addEventListener('click', openActivityModal);
                const actClose = document.getElementById('activity-close');
                if (actClose) actClose.addEventListener('click', closeActivityModal);
                const actBackdrop = document.getElementById('activity-modal-backdrop');
                if (actBackdrop) actBackdrop.addEventListener('click', closeActivityModal);
                const actRefresh = document.getElementById('activity-refresh');
                if (actRefresh) actRefresh.addEventListener('click', loadActivityLogs);"""
new2 = """                const btnActivity = document.getElementById('btn-activity-log');
                if (btnActivity) btnActivity.addEventListener('click', (e) => { e.preventDefault(); openActivityModal(); });
                const actClose = document.getElementById('activity-close');
                if (actClose) actClose.addEventListener('click', (e) => { e.preventDefault(); closeActivityModal(); });
                const actBackdrop = document.getElementById('activity-modal-backdrop');
                if (actBackdrop) actBackdrop.addEventListener('click', closeActivityModal);
                const actRefresh = document.getElementById('activity-refresh');
                if (actRefresh) actRefresh.addEventListener('click', (e) => { e.preventDefault(); loadActivityLogs(); });"""
if old2 in t:
    t = t.replace(old2, new2)
    print('listeners patched')
else:
    print('listeners not found')

# Also add a direct fallback binding in case initAuth flow changes
old3 = """            async function initAuth() {"""
new3 = """            // Fallback direct binding (in case auth flow is altered)
            document.addEventListener('click', (e) => {
                const btn = e.target.closest && e.target.closest('#btn-activity-log');
                if (btn) { e.preventDefault(); openActivityModal(); }
            });

            async function initAuth() {"""
if old3 in t:
    t = t.replace(old3, new3, 1)
    print('fallback binding added')

pathlib.Path('Dashboard/index.html').write_text(t, encoding='utf-8')
print('ok')
