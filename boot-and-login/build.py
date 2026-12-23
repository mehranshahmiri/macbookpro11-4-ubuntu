import os, pathlib, shutil, subprocess, gi
gi.require_version('GdkPixbuf', '2.0')
from gi.repository import GdkPixbuf
home = pathlib.Path.home()
B = home / '.local/src/macos-rice/brand'
theme = home / '.themes/WhiteSur-Dark/gnome-shell'
apple = home / '.local/share/gnome-shell/extensions/macpanel@local/apple-symbolic.svg'
src = '/usr/share/gnome-shell/theme/Yaru/gnome-shell-theme.gresource'
out = B / 'gdm'
prefix = '/org/gnome/shell/theme/'
names = []
for r in subprocess.check_output(['gresource', 'list', src], text=True).split():
    p = out / r.removeprefix(prefix)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(subprocess.check_output(['gresource', 'extract', src, r]))
    names.append(r.removeprefix(prefix))
for f in theme.rglob('*'):
    rel = f.relative_to(theme)
    if f.is_file() and f.suffix != '.css':
        (out / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(f, out / rel)
        names.append(str(rel))
css = (theme / 'gnome-shell.css').read_text()
for a in (str(theme) + '/', ''):
    for q in ('', '"', "'"):
        css = css.replace(f'url({q}{a}assets/', f'url({q}resource://{prefix}assets/')
css += f'\n#lockDialogGroup {{ background: url("resource://{prefix}background.png"); background-size: cover; }}\n'
for n in names:
    if n.endswith('.css') and n != 'pad-osd.css':
        (out / n).write_text(css)
GdkPixbuf.Pixbuf.new_from_file_at_scale(str(home / '.local/share/backgrounds/bigsur-style.jpg'), 2880, -1, True).savev(str(out / 'background.png'), 'png', [], [])
names.append('background.png')
files = ''.join(f'<file>{n}</file>' for n in sorted(set(names)))
(B / 'gdm.xml').write_text(f'<gresources><gresource prefix="/org/gnome/shell/theme">{files}</gresource></gresources>')
subprocess.run(['glib-compile-resources', f'--sourcedir={out}', f'--target={B}/gdm.gresource', str(B / 'gdm.xml')], check=True)
# white logo for boot and login, grey one for light backgrounds
svg = apple.read_text()
(B / 'png/hackintosh-logo.svg').write_text(svg.replace('fill:#fff', 'fill:#8e8e93'))
for name, size in (('watermark', 128), ('login-logo', 64)):
    GdkPixbuf.Pixbuf.new_from_file_at_scale(str(apple), size, size, True).savev(str(B / f'png/{name}.png'), 'png', [], [])
