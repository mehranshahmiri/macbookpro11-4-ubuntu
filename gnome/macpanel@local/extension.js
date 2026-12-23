import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';
import {Extension, InjectionManager} from 'resource:///org/gnome/shell/extensions/extension.js';
import {ModalDialog} from 'resource:///org/gnome/shell/ui/modalDialog.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as SystemActions from 'resource:///org/gnome/shell/misc/systemActions.js';
import {Spotlight} from './spotlight.js';
import {FanControl} from './fan.js';

export default class MacPanel extends Extension {
    enable() {
        // Enter in a system dialog picks the action button, not Cancel
        this._dialogs = new InjectionManager();
        this._dialogs.overrideMethod(ModalDialog.prototype, 'addButton', original => function (info) {
            const button = original.call(this, info);
            if (info.key !== Clutter.KEY_Escape)
                this.setInitialKeyFocus(button);
            return button;
        });
        const panel = Main.panel;
        panel.add_style_class_name('macpanel');
        // Frosted glass: blur whatever is behind the bar
        this._blur = new Shell.BlurEffect({mode: Shell.BlurMode.BACKGROUND, radius: 60, brightness: 0.85});
        panel.add_effect(this._blur);

        this._system = new PanelMenu.Button(0.0, 'System menu');
        this._system.add_child(new St.Icon({gicon: Gio.icon_new_for_string(`${this.path}/apple-symbolic.svg`), style_class: 'system-status-icon macpanel-apple'}));
        const actions = SystemActions.getDefault();
        const item = (label, fn) => this._system.menu.addAction(label, fn);
        const separator = () => this._system.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        const launch = id => Shell.AppSystem.get_default().lookup_app(id)?.activate();
        item('About This Mac', () => {
            try {
                Gio.Subprocess.new(['gjs', '-m', `${this.path}/about.js`], Gio.SubprocessFlags.NONE);
            } catch (e) {
                logError(e);
            }
        });
        item('System Preferences…', () => launch('local.hackintosh.Preferences.desktop'));
        separator();
        item('Sleep', () => actions.activateAction('suspend'));
        item('Restart…', () => actions.activateAction('restart'));
        item('Shut Down…', () => actions.activateAction('power-off'));
        separator();
        item('Lock Screen', () => actions.activateAction('lock-screen'));
        item('Log Out…', () => actions.activateAction('logout'));
        this._system.menu.actor.add_style_class_name('macpanel-menu');
        // open flush under the button's left edge, not from its middle
        this._system.menu.setSourceAlignment(0);
        panel.addToStatusArea('macpanel-system', this._system, 0, 'left');

        this._app = new PanelMenu.Button(0.0, 'Application menu');
        this._label = new St.Label({style_class: 'macpanel-app', y_align: Clutter.ActorAlign.CENTER});
        this._app.add_child(this._label);
        this._app.menu.addAction('New Window', () => this._focus?.open_new_window(-1));
        this._app.menu.addAction('Quit', () => this._focus?.request_quit());
        this._app.menu.actor.add_style_class_name('macpanel-menu');
        // open flush under the button's left edge, not from its middle
        this._app.menu.setSourceAlignment(0);
        panel.addToStatusArea('macpanel-app', this._app, 1, 'left');

        this._tracker = Shell.WindowTracker.get_default();
        this._tracker.connectObject('notify::focus-app', () => this._sync(), this);
        this._sync();

        this._activities = panel.statusArea.activities;
        this._activities?.container.hide();

        this._clock = panel.statusArea.dateMenu.container;
        panel._centerBox.remove_child(this._clock);
        panel._rightBox.insert_child_below(this._clock, panel.statusArea.quickSettings.container);

        this._fan = new FanControl();

        this._hidden = [];
        this._pinchId = global.stage.connect('captured-event', (_stage, event) => this._onPinch(event));

        this._spotlight = new Spotlight();
        Main.wm.addKeybinding('spotlight', this.getSettings(), Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW | Shell.ActionMode.POPUP,
            () => this._spotlight.toggle());
    }

    // Terminals need their own Option/Command+Backspace
    _setKeys(mode) {
        if (mode === this._keys)
            return;
        this._keys = mode;
        try {
            Gio.Subprocess.new(['sudo', '-n', '/usr/local/sbin/hackintosh-keys', mode], Gio.SubprocessFlags.NONE);
        } catch (e) {
            logError(e);
        }
    }

    _sync() {
        this._setKeys(this._tracker.focus_app?.get_id() === 'org.gnome.Ptyxis.desktop' ? 'terminal' : 'gui');
        this._focus = this._tracker.focus_app;
        this._label.text = this._focus?.get_name() ?? '';
        this._app.visible = !!this._focus;
    }

    // Four fingers, as on a Mac: pinch for Launchpad, spread for the desktop
    _onPinch(event) {
        if (event.type() !== Clutter.EventType.TOUCHPAD_PINCH ||
            event.get_touchpad_gesture_finger_count() < 4)
            return Clutter.EVENT_PROPAGATE;

        const phase = event.get_gesture_phase();
        if (phase === Clutter.TouchpadGesturePhase.BEGIN) {
            this._pinchDone = false;
        } else if (phase === Clutter.TouchpadGesturePhase.UPDATE && !this._pinchDone) {
            const scale = event.get_gesture_pinch_scale();
            if (scale < 0.75) {
                this._pinchDone = true;
                if (this._hidden.length)
                    this._restoreWindows();
                else
                    Main.overview.showApps();
            } else if (scale > 1.3) {
                this._pinchDone = true;
                if (Main.overview.visible)
                    Main.overview.hide();
                else
                    this._showDesktop();
            }
        }
        return Clutter.EVENT_STOP;
    }

    _showDesktop() {
        const windows = global.workspace_manager.get_active_workspace().list_windows()
            .filter(w => !w.minimized && w.window_type === Meta.WindowType.NORMAL);
        if (!windows.length) {
            this._restoreWindows();
            return;
        }
        this._hidden = windows;
        windows.forEach(w => w.minimize());
    }

    _restoreWindows() {
        const open = global.display.list_all_windows();
        this._hidden.filter(w => open.includes(w)).forEach(w => w.unminimize());
        this._hidden = [];
    }

    disable() {
        this._dialogs.clear();
        this._dialogs = null;
        Main.panel.remove_effect(this._blur);
        this._blur = null;
        this._setKeys('gui');
        this._keys = null;
        global.stage.disconnect(this._pinchId);
        this._hidden = [];
        Main.wm.removeKeybinding('spotlight');
        this._fan.destroy();
        this._fan = null;
        this._spotlight.destroy();
        this._spotlight = null;
        this._tracker.disconnectObject(this);
        Main.panel._rightBox.remove_child(this._clock);
        Main.panel._centerBox.add_child(this._clock);
        this._activities?.container.show();
        this._system.destroy();
        this._app.destroy();
        Main.panel.remove_style_class_name('macpanel');
        this._tracker = this._focus = this._clock = this._activities = null;
        this._system = this._app = this._label = null;
    }
}
