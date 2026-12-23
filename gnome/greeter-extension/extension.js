import GLib from 'gi://GLib';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {ATIndicator} from 'resource:///org/gnome/shell/ui/status/accessibility.js';

function find(actor, styleClass) {
    if (actor.has_style_class_name?.(styleClass))
        return actor;
    for (const child of actor.get_children()) {
        const found = find(child, styleClass);
        if (found)
            return found;
    }
    return null;
}

export default class HackintoshGreeter extends Extension {
    enable() {
        this._indicator = new ATIndicator();
        Main.panel.addToStatusArea('hackintosh-a11y', this._indicator, 0, 'right');

        // The login dialog may be built after extensions load. The bottom
        // button is only hidden once the top bar one is in place.
        let tries = 40;
        this._timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 250, () => {
            this._button = find(global.stage, 'a11y-button');
            if (this._button && this._indicator.visible)
                this._button.hide();
            else if (--tries > 0)
                return GLib.SOURCE_CONTINUE;
            this._timer = 0;
            return GLib.SOURCE_REMOVE;
        });
    }

    disable() {
        if (this._timer)
            GLib.source_remove(this._timer);
        this._timer = 0;
        this._button?.show();
        this._indicator.destroy();
        this._indicator = this._button = null;
    }
}
