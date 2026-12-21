import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
checks = [
    'id="btn-activity-log"',
    'id="activity-modal"',
    'id="activity-tbody"',
    'id="activity-empty"',
    'id="activity-close"',
    'id="activity-refresh"',
    'id="activity-modal-backdrop"',
    "function openActivityModal",
    "function loadActivityLogs",
    "btnActivity.addEventListener('click', openActivityModal)",
    "activity_logs",
]
for c in checks:
    print(c, '->', c in t)
idx = t.find('id="activity-modal"')
print('modal pos', idx, 'script end pos', t.rfind('</script>'))
