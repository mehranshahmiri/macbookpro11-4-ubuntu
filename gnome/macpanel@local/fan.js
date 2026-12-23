// Fan speeds in the top bar, with minimum-speed presets (see /usr/local/sbin/hackintosh-fan).
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

const SMC = '/sys/devices/platform/applesmc.768';
// [id, label, left fan minimum]; keep in step with the helper script
const PRESETS = [['auto', 'Automatic', 2160], ['medium', 'Medium', 3500], ['high', 'High', 4800], ['max', 'Full Blast', 6156]];

const read = path => {
    try { return new TextDecoder().decode(GLib.file_get_contents(path)[1]).trim(); } catch { return ''; }
};

function cpuTemperature() {
    for (let i = 0; i < 10; i++) {
        const zone = `/sys/class/thermal/thermal_zone${i}`;
        if (read(`${zone}/type`) === 'x86_pkg_temp')
            return Math.round(Number(read(`${zone}/temp`)) / 1000);
    }
    return null;
}

export class FanControl {
    constructor() {
        this._button = new PanelMenu.Button(0.0, 'Fan control');
        this._label = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        this._button.add_child(this._label);
        const menu = this._button.menu;
        menu.actor.add_style_class_name('macpanel-menu');
        this._info = [0, 1, 2].map(() => {
            const item = new PopupMenu.PopupMenuItem('', {reactive: false});
            menu.addMenuItem(item);
            return item;
        });
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this._presets = PRESETS.map(([id, label]) => menu.addAction(label, () => this._set(id)));
        Main.panel.addToStatusArea('macpanel-fan', this._button, 0, 'right');
        this._timer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 3, () => {
            this._update();
            return GLib.SOURCE_CONTINUE;
        });
        this._update();
    }

    _update() {
        const left = Number(read(`${SMC}/fan1_input`)), right = Number(read(`${SMC}/fan2_input`));
        this._label.text = `❋ ${Math.round((left + right) / 2)} rpm`;
        this._info[0].label.text = `Left fan: ${left} rpm`;
        this._info[1].label.text = `Right fan: ${right} rpm`;
        this._info[2].label.text = `CPU: ${cpuTemperature() ?? '–'} °C`;
        const min = Number(read(`${SMC}/fan1_min`));
        PRESETS.forEach(([, label, rpm], i) => {
            // the SMC rounds what it is given, so match approximately
            this._presets[i].label.text = `${Math.abs(min - rpm) < 50 ? '✓ ' : '    '}${label}`;
        });
    }

    _set(id) {
        try {
            const proc = Gio.Subprocess.new(['sudo', '-n', '/usr/local/sbin/hackintosh-fan', id], Gio.SubprocessFlags.NONE);
            proc.wait_check_async(null, (p, result) => {
                try {
                    p.wait_check_finish(result);
                } catch (e) {
                    Main.notify('Fan control', `Could not change the fan speed: ${e.message}`);
                }
                if (this._button)
                    this._update();
            });
        } catch (e) {
            logError(e);
        }
    }

    destroy() {
        GLib.source_remove(this._timer);
        this._button.destroy();
        this._button = null;
    }
}
