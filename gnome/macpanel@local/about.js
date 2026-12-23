// "About This Mac" window. Run: gjs -m about.js
import Gtk from 'gi://Gtk?version=4.0';
import Gdk from 'gi://Gdk?version=4.0';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

const dir = GLib.path_get_dirname(GLib.filename_from_uri(import.meta.url)[0]);
const read = p => {
    try { return new TextDecoder().decode(GLib.file_get_contents(p)[1]); } catch { return ''; }
};
const osName = GLib.get_os_info('PRETTY_NAME') ?? 'Linux';
const osVersion = GLib.get_os_info('VERSION_ID') ?? '';
const kernel = read('/proc/sys/kernel/osrelease').trim();
const product = read('/sys/class/dmi/id/product_name').trim();
const model = product === 'MacBookPro11,4' ? 'MacBook Pro (Retina, 15-inch, Mid 2015)' : product;
const cpu = (read('/proc/cpuinfo').match(/model name\s*:\s*(.*)/)?.[1] ?? '')
    .replace(/\(R\)|\(TM\)|CPU /g, '');
// MemTotal excludes memory reserved by firmware and crash kernel, so round up to the installed size
const memory = Math.ceil(Number(read('/proc/meminfo').match(/MemTotal:\s*(\d+)/)?.[1] ?? 0) / 1048576 / 4) * 4;
const disk = Gio.File.new_for_path('/').query_filesystem_info('filesystem::*', null);
const gb = key => Math.round(disk.get_attribute_uint64(key) / 1e9);

const app = new Gtk.Application({application_id: 'local.hackintosh.About'});
app.connect('activate', () => {
    if (app.active_window) return app.active_window.present();

    const css = new Gtk.CssProvider();
    css.load_from_string(`
        .about { padding: 26px 34px 22px 34px; }
        .about-name { font-size: 26pt; font-weight: bold; }
        .about-key { font-weight: bold; }
        .about-dim { opacity: 0.6; font-size: 9pt; }`);
    Gtk.StyleContext.add_provider_for_display(Gdk.Display.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);

    const label = (text, cls, xalign = 0) => {
        const l = new Gtk.Label({label: text, xalign, selectable: false});
        if (cls) l.add_css_class(cls);
        return l;
    };
    const logo = Gtk.Image.new_from_gicon(Gio.FileIcon.new(Gio.File.new_for_path(`${dir}/apple-symbolic.svg`)));
    logo.pixel_size = 130;
    logo.valign = Gtk.Align.CENTER;

    const info = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 4});
    info.append(label(osName, 'about-name'));
    info.append(label(`Version ${osVersion} (kernel ${kernel})`, 'about-dim'));
    const grid = new Gtk.Grid({column_spacing: 10, row_spacing: 3, margin_top: 12});
    [['', model], ['Processor', cpu], ['Memory', `${memory} GB`], ['Graphics', 'Intel Iris Pro (Crystal Well)'],
        ['Storage', `${gb('filesystem::free')} GB free of ${gb('filesystem::size')} GB`]].forEach(([k, v], i) => {
        if (k) {
            grid.attach(label(k, 'about-key'), 0, i, 1, 1);
            grid.attach(label(v), 1, i, 1, 1);
        } else {
            grid.attach(label(v, 'about-key'), 0, i, 2, 1);
        }
    });
    info.append(grid);

    const buttons = new Gtk.Box({spacing: 8, margin_top: 16});
    const button = (text, ids) => {
        const b = new Gtk.Button({label: text});
        b.connect('clicked', () => ids.map(id => Gio.DesktopAppInfo.new(id)).find(a => a)?.launch([], null));
        buttons.append(b);
    };
    const report = new Gtk.Button({label: 'System Report…'});
    report.connect('clicked', () => Gio.Subprocess.new(
        ['ptyxis', '--new-window', '--', 'zsh', '-c', 'fastfetch; exec zsh'], Gio.SubprocessFlags.NONE));
    buttons.append(report);
    button('Software Update…', ['update-manager.desktop']);
    info.append(buttons);

    const box = new Gtk.Box({spacing: 32});
    box.add_css_class('about');
    box.append(logo);
    box.append(info);

    const header = new Gtk.HeaderBar({title_widget: new Gtk.Label({label: ''})});
    const win = new Gtk.ApplicationWindow({application: app, title: 'About This Mac', resizable: false, child: box});
    win.set_titlebar(header);
    const keys = new Gtk.EventControllerKey();
    keys.connect('key-pressed', (_c, key, _code, state) => {
        const close = key === Gdk.KEY_Escape || (key === Gdk.KEY_w && state & Gdk.ModifierType.CONTROL_MASK);
        if (close) win.close();
        return !!close;
    });
    win.add_controller(keys);
    win.present();

    // For testing: save a picture of the window and quit
    const shot = GLib.getenv('ABOUT_SHOT');
    if (shot) {
        GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1500, () => {
            const paintable = Gtk.WidgetPaintable.new(win);
            const w = win.get_width(), h = win.get_height();
            const snapshot = new Gtk.Snapshot();
            paintable.snapshot(snapshot, w, h);
            win.get_renderer().render_texture(snapshot.to_node(), null).save_to_png(shot);
            win.close();
            return GLib.SOURCE_REMOVE;
        });
    }
});
app.run([System.programInvocationName]);
