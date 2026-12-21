import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
for id in ['btn-activity-log','activity-modal','activity-tbody','activity-empty','activity-close','activity-refresh','activity-modal-backdrop','auth-gate','user-bar']:
    print(id, t.count(f'id="{id}"'))
