"""Rebuild the portable admin page with Python 3 and Node.js. No extra packages."""
import base64
import json
import re
import subprocess
from pathlib import Path

admin = Path(__file__).resolve().parent
source = admin / 'src'
project = admin.parent
assets = project / 'assets'
mime = {'.woff': 'font/woff', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp'}

def read(path):
    return path.read_text(encoding='utf-8')

def uri(path):
    return 'data:' + mime[path.suffix] + ';base64,' + base64.b64encode(path.read_bytes()).decode()

def quoted(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')

def css(path):
    return re.sub(r'url\(([^)]+\.woff)\)', lambda m: 'url('+uri(path.parent / m[1])+')', read(path))

licenses = '\n/*\n' + '\n'.join(read(f) for f in sorted((assets / 'fonts').glob('*-license.txt'))) + '\n*/'
page = read(project / 'index.html')
if '<script src="scripts/catalog.js"></script>' not in page:
    raise ValueError('Rebuild using the original multi-file gallery in the project folder.')
page = page.replace('<link rel="stylesheet" href="styles/gallery.css">', '<style>'+css(project / 'styles/gallery.css')+licenses+'</style>')
page = page.replace('<script src="scripts/catalog.js"></script>', '<script id="portfolio-data" type="application/json">{PORTFOLIO_DATA}</script>')
engine = read(source / 'loader.js').replace('/*START*/', read(project / 'scripts/gallery.js'))
page = page.replace('<script src="scripts/gallery.js"></script>', '<script>'+engine+'</script>')
catalog = read(project / 'scripts/catalog.js')+'\nprocess.stdout.write(JSON.stringify({artist,works}));'
sample = json.loads(subprocess.check_output(['node', '-e', catalog]))
sample['embedded'] = {f.relative_to(project).as_posix(): uri(f) for f in sorted(assets.rglob('*')) if f.suffix in ('.webp','.mp3','.svg')}
app = read(source / 'index.template.html')
app = app.replace('/*STYLE*/', css(source / 'style.css')+licenses).replace('<!--ICONS-->', read(source / 'icons.svg'))
app = app.replace('/*APP*/', read(source / 'app.js')+'\n'+read(source / 'cloud.js')+'\ninit();')
app = app.replace('GALLERY_SOURCE', quoted(page)).replace('STARTER_DATA', quoted(sample)).replace('SETUP_SQL', quoted(read(admin / 'supabase/schema.sql')))
(admin / 'index.html').write_text(app, encoding='utf-8')
print('Built admin/index.html')
