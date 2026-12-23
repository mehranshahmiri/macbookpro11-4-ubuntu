import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const MAX_RESULTS = 7;

export class Spotlight {
    constructor() {
        this.actor = new St.Widget({reactive: true, visible: false});
        this._box = new St.BoxLayout({style_class: 'spotlight', orientation: Clutter.Orientation.VERTICAL, reactive: true});
        this.entry = new St.Entry({style_class: 'spotlight-entry', hint_text: 'Spotlight Search', can_focus: true,
            primary_icon: new St.Icon({icon_name: 'edit-find-symbolic', icon_size: 22})});
        this._list = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL});
        this._box.add_child(this.entry);
        this._box.add_child(this._list);
        this.actor.add_child(this._box);
        Main.layoutManager.addTopChrome(this.actor);

        this.entry.clutter_text.connect('text-changed', () => this._search());
        this.entry.clutter_text.connect('key-press-event', (_a, event) => this._onKey(event));
        this.actor.connect('button-press-event', (_a, event) => {
            const [x, y] = event.get_coords();
            const [bx, by] = this._box.get_transformed_position();
            if (x < bx || y < by || x > bx + this._box.width || y > by + this._box.height)
                this.close();
            return Clutter.EVENT_STOP;
        });
    }

    toggle() {
        this._grab ? this.close() : this.open();
    }

    open() {
        const monitor = Main.layoutManager.currentMonitor;
        this.actor.set_position(monitor.x, monitor.y);
        this.actor.set_size(monitor.width, monitor.height);
        this._box.set_width(620);
        this._box.set_position((monitor.width - 620) / 2, monitor.height * 0.2);
        this.entry.set_text('');
        this._search();
        this.actor.remove_all_transitions();
        this.actor.show();
        this.actor.opacity = 0;
        this.actor.ease({opacity: 255, duration: 140, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
        this._box.set_pivot_point(0.5, 0);
        this._box.set_scale(0.96, 0.96);
        this._box.ease({scale_x: 1, scale_y: 1, duration: 180, mode: Clutter.AnimationMode.EASE_OUT_CUBIC});
        this._grab = Main.pushModal(this.actor);
        this.entry.grab_key_focus();
    }

    close() {
        if (this._grab)
            Main.popModal(this._grab);
        this._grab = null;
        this.actor.ease({opacity: 0, duration: 100, mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => this.actor.hide()});
    }

    _results(query) {
        const results = [];
        if (/^[\d\s.+\-*/()]+$/.test(query) && /\d\s*[+\-*/]/.test(query)) {
            try {
                const value = String(Function(`"use strict"; return (${query});`)());
                results.push({name: `= ${value}`, icon: new Gio.ThemedIcon({name: 'accessories-calculator'}),
                    run: () => St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, value)});
            } catch {
                // incomplete expression
            }
        }
        const appSystem = Shell.AppSystem.get_default();
        for (const id of Shell.AppSystem.search(query).flat()) {
            const app = appSystem.lookup_app(id);
            if (app?.get_app_info().should_show())
                results.push({name: app.get_name(), icon: app.get_icon(), run: () => app.activate()});
            if (results.length >= MAX_RESULTS)
                break;
        }
        results.push({name: `Search the web for “${query}”`, icon: new Gio.ThemedIcon({name: 'web-browser'}),
            run: () => Gio.AppInfo.launch_default_for_uri(
                `https://duckduckgo.com/?q=${GLib.uri_escape_string(query, null, false)}`,
                global.create_app_launch_context(0, -1))});
        return results;
    }

    _search() {
        const query = this.entry.get_text().trim();
        this._list.destroy_all_children();
        this.results = query ? this._results(query) : [];
        this._rows = this.results.map((result, i) => {
            const row = new St.Button({style_class: 'spotlight-row', x_expand: true});
            const content = new St.BoxLayout({x_expand: true});
            content.add_child(new St.Icon({gicon: result.icon, icon_size: 28}));
            content.add_child(new St.Label({text: result.name, y_align: Clutter.ActorAlign.CENTER}));
            row.set_child(content);
            row.connect('clicked', () => this._activate(i));
            this._list.add_child(row);
            return row;
        });
        this._select(0);
    }

    _select(index) {
        this._rows[this._selected]?.remove_style_pseudo_class('selected');
        this._selected = Math.max(0, Math.min(index, this._rows.length - 1));
        this._rows[this._selected]?.add_style_pseudo_class('selected');
    }

    _activate(index) {
        const result = this.results[index];
        if (!result)
            return;
        this.close();
        result.run();
    }

    _onKey(event) {
        const key = event.get_key_symbol();
        if (key === Clutter.KEY_Escape)
            this.close();
        else if (key === Clutter.KEY_Down)
            this._select(this._selected + 1);
        else if (key === Clutter.KEY_Up)
            this._select(this._selected - 1);
        else if (key === Clutter.KEY_Return || key === Clutter.KEY_KP_Enter)
            this._activate(this._selected);
        else
            return Clutter.EVENT_PROPAGATE;
        return Clutter.EVENT_STOP;
    }

    destroy() {
        this.close();
        this.actor.remove_all_transitions();
        this.actor.destroy();
    }
}
