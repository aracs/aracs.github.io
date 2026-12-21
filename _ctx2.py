import pathlib
t = pathlib.Path('Dashboard/index.html').read_text(encoding='utf-8')
idx = t.find('id="activity-modal"')
# find line number
line = t[:idx].count('\n') + 1
print('line', line)
# show surrounding lines
lines = t.splitlines()
for i in range(max(0,line-8), min(len(lines), line+10)):
    print(f'{i+1}: {lines[i][:200]}')
