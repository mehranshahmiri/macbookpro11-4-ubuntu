// Big Sur style "System Preferences": a grid that opens the real Settings pages
import Gtk from 'gi://Gtk?version=4.0';
import Gdk from 'gi://Gdk?version=4.0';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

// [label, Settings page, icon, extra search words]
const SECTIONS = [
    [
        ['General', 'system', 'preferences-system', 'about date time region language users'],
        ['Desktop &\nAppearance', 'background', 'preferences-desktop-wallpaper', 'wallpaper dark theme'],
        ['Dock & Mission\nControl', 'multitasking', 'preferences-desktop-workspaces', 'spaces hot corner'],
        ['Notifications', 'notifications', 'preferences-system-notifications', 'focus'],
        ['Spotlight', 'search', 'preferences-system-search', 'search'],
        ['Accessibility', 'universal-access', 'preferences-desktop-accessibility', 'zoom'],
        ['Security &\nPrivacy', 'privacy', 'preferences-system-privacy', 'lock screen camera location'],
    ],
    [
        ['Displays', 'display', 'preferences-desktop-display', 'resolution night light scale'],
        ['Sound', 'sound', 'preferences-desktop-sound', 'volume microphone'],
        ['Battery', 'power', 'preferences-system-power-management', 'power sleep'],
        ['Keyboard', 'keyboard', 'preferences-desktop-keyboard', 'shortcuts input'],
        ['Trackpad &\nMouse', 'mouse', 'preferences-desktop-touchpad', 'scroll click'],
        ['Printers &\nScanners', 'printers', 'preferences-desktop-printer', ''],
        ['Color', 'color', 'preferences-desktop-color', 'profile'],
    ],
    [
        ['Wi-Fi', 'wifi', 'network-wireless', 'wireless internet'],
        ['Network', 'network', 'preferences-system-network', 'vpn ethernet proxy'],
        ['Bluetooth', 'bluetooth', 'preferences-bluetooth', ''],
        ['Internet\nAccounts', 'online-accounts', 'preferences-desktop-online-accounts', 'google mail'],
        ['Sharing', 'sharing', 'preferences-system-sharing', 'remote desktop'],
        ['Applications', 'applications', 'preferences-desktop-apps', 'default permissions'],
        ['Screen Time', 'wellbeing', 'preferences-system-time', 'wellbeing break'],
    ],
];

const read = path => {
    try { return new TextDecoder().decode(GLib.file_get_contents(path)[1]); } catch { return ''; }
};

// Account on the left, this computer's shortcuts on the right, as in Big Sur
function makeHeader(open) {
    const user = GLib.get_user_name();
    let name = GLib.get_real_name();
    if (!name || name === 'Unknown') name = user;
    const product = read('/sys/class/dmi/id/product_name').trim();
    const model = product === 'MacBookPro11,4' ? 'MacBook Pro (15-inch, Mid 2015)' : product;

    const picture = [`/var/lib/AccountsService/icons/${user}`, `${GLib.get_home_dir()}/.face`]
        .find(f => GLib.file_test(f, GLib.FileTest.EXISTS));
    const avatar = picture
        ? new Gtk.Picture({file: Gio.File.new_for_path(picture), content_fit: Gtk.ContentFit.COVER})
        : new Gtk.Label({label: name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()});
    avatar.add_css_class('prefs-avatar');
    avatar.set_size_request(64, 64);
    const circle = new Gtk.Box({overflow: Gtk.Overflow.HIDDEN, valign: Gtk.Align.CENTER, halign: Gtk.Align.CENTER});
    circle.add_css_class('prefs-circle');
    circle.append(avatar);

    const text = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 2, valign: Gtk.Align.CENTER});
    for (const [value, cls] of [[name, 'prefs-name'], ['Account, password and login', 'prefs-sub'], [model, 'prefs-sub']]) {
        const label = new Gtk.Label({label: value, xalign: 0});
        label.add_css_class(cls);
        text.append(label);
    }
    const account = new Gtk.Box({spacing: 14});
    account.append(circle);
    account.append(text);

    const flat = (child, action) => {
        const button = new Gtk.Button({child});
        button.add_css_class('flat');
        button.add_css_class('prefs-item');
        button.connect('clicked', action);
        return button;
    };
    const header = new Gtk.Box({spacing: 4});
    header.add_css_class('prefs-section');
    header.add_css_class('prefs-top');
    header.append(flat(account, () => open('system', 'users')));
    header.append(new Gtk.Box({hexpand: true}));

    const run = argv => Gio.Subprocess.new(argv, Gio.SubprocessFlags.NONE);
    const about = `${GLib.get_home_dir()}/.local/share/gnome-shell/extensions/macpanel@local/about.js`;
    for (const [label, icon, action] of [
        ['About This\nMac', 'computer', () => run(['gjs', '-m', about])],
        ['Software\nUpdate', 'system-software-update', () => run(['update-manager'])],
    ]) {
        const content = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 6, width_request: 92});
        content.append(new Gtk.Image({icon_name: icon, pixel_size: 44}));
        content.append(new Gtk.Label({label, justify: Gtk.Justification.CENTER}));
        header.append(flat(content, action));
    }
    return header;
}

const app = new Gtk.Application({application_id: 'local.hackintosh.Preferences'});
app.connect('activate', () => {
    if (app.active_window) return app.active_window.present();

    const css = new Gtk.CssProvider();
    css.load_from_string(`
        .prefs-section { padding: 10px 14px; }
        .prefs-alt { background-color: alpha(white, 0.045); }
        .prefs-item { padding: 8px 2px; background: none; border: none; box-shadow: none; font-weight: normal; }
        .prefs-item:hover { background-color: alpha(white, 0.08); }
        .prefs-item label { font-size: 9.5pt; }
        .prefs-top { padding: 14px; border-bottom: 1px solid alpha(white, 0.12); }
        .prefs-circle { border-radius: 999px; }
        .prefs-avatar { background: linear-gradient(#a9adb8, #7b808c); color: white; }
        label.prefs-avatar { font-size: 20pt; font-weight: bold; }
        .prefs-item label.prefs-name { font-size: 15pt; }
        .prefs-item label.prefs-sub { font-size: 9pt; opacity: 0.6; }`);
    Gtk.StyleContext.add_provider_for_display(Gdk.Display.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);

    const win = new Gtk.ApplicationWindow({application: app, title: 'System Preferences', resizable: false});
    const open = (...page) => {
        try {
            Gio.Subprocess.new(['gnome-control-center', ...page], Gio.SubprocessFlags.NONE);
        } catch (e) {
            logError(e);
        }
    };

    const search = new Gtk.SearchEntry({placeholder_text: 'Search', width_chars: 18});
    const header = new Gtk.HeaderBar();
    header.pack_end(search);
    win.set_titlebar(header);

    const items = [];
    const body = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL});
    body.append(makeHeader(open));
    SECTIONS.forEach((section, row) => {
        const grid = new Gtk.Box({homogeneous: true, spacing: 4});
        grid.add_css_class('prefs-section');
        if (row % 2) grid.add_css_class('prefs-alt');
        for (const [name, page, icon, words] of section) {
            const content = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 6, width_request: 92});
            content.append(new Gtk.Image({icon_name: icon, pixel_size: 44}));
            content.append(new Gtk.Label({label: name, justify: Gtk.Justification.CENTER, height_request: 34, yalign: 0}));
            const button = new Gtk.Button({child: content});
            button.add_css_class('flat');
            button.add_css_class('prefs-item');
            button.connect('clicked', () => open(page));
            grid.append(button);
            items.push({button, page, text: `${name} ${words}`.replace(/\n/g, ' ').toLowerCase()});
        }
        body.append(grid);
    });
    win.set_child(body);

    const matches = () => items.filter(i => i.text.includes(search.text.trim().toLowerCase()));
    search.connect('search-changed', () => {
        const found = new Set(matches());
        items.forEach(i => (i.button.opacity = found.has(i) ? 1 : 0.25));
    });
    search.connect('activate', () => {
        const [first] = matches();
        if (search.text.trim() && first) open(first.page);
    });

    const keys = new Gtk.EventControllerKey();
    keys.connect('key-pressed', (_c, key, _code, state) => {
        const close = key === Gdk.KEY_Escape || (key === Gdk.KEY_w && state & Gdk.ModifierType.CONTROL_MASK);
        if (close) win.close();
        return !!close;
    });
    win.add_controller(keys);
    win.present();

    const theme = Gtk.IconTheme.get_for_display(Gdk.Display.get_default());
    const missing = SECTIONS.flat().map(i => i[2]).filter(i => !theme.has_icon(i));
    if (missing.length) console.log(`missing icons: ${missing}`);

    // For testing: save a picture of the window and quit
    const shot = GLib.getenv('PREFS_SHOT');
    if (shot) {
        GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1500, () => {
            const snapshot = new Gtk.Snapshot();
            Gtk.WidgetPaintable.new(win).snapshot(snapshot, win.get_width(), win.get_height());
            win.get_renderer().render_texture(snapshot.to_node(), null).save_to_png(shot);
            win.close();
            return GLib.SOURCE_REMOVE;
        });
    }
});
app.run([System.programInvocationName]);
