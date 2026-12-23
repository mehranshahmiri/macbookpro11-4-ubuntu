# The Big Sur look

## Ready-made parts (by [vinceliuice](https://github.com/vinceliuice))
- [WhiteSur GTK theme](https://github.com/vinceliuice/WhiteSur-gtk-theme), installed with `./install.sh -c dark -l --shell -i apple -sf`
- [WhiteSur icons](https://github.com/vinceliuice/WhiteSur-icon-theme) and [cursors](https://github.com/vinceliuice/WhiteSur-cursors)
- A WhiteSur wallpaper
- SF Pro and SF Mono fonts, downloaded from Apple's developer site under Apple's licence

## Settings
```shell
dconf load /org/gnome/shell/extensions/dash-to-dock/ < gnome/settings/dash-to-dock.ini
dconf load /org/gnome/desktop/interface/ < gnome/settings/interface.ini
dconf load /org/gnome/desktop/wm/preferences/ < gnome/settings/window-manager.ini
```
Back up first with `dconf dump / > backup.ini`.

## Own GNOME extension: `gnome/macpanel@local`
System menu, app name, clock on the right, blurred top bar, Spotlight-style search, fan menu, four-finger pinch, About This Mac, and Enter choosing the action button in system dialogs.

```shell
cp -r gnome/macpanel@local ~/.local/share/gnome-shell/extensions/
glib-compile-schemas ~/.local/share/gnome-shell/extensions/macpanel@local/schemas
# log out and in, then:
gnome-extensions enable macpanel@local
```
- `apple-symbolic.svg` here is a plain circle. Use your own icon.
- The fan menu needs `system/hackintosh-fan` in `/usr/local/sbin` (root-owned) and a sudoers rule for it.
- Terminal key switching needs the helper created by `boot-and-login/optimise.sh`.

`gnome/preferences/prefs.js` is a System Preferences style grid: `gjs -m prefs.js`.

## Login screen and boot splash
`boot-and-login/` has the scripts that build a GDM theme and a Plymouth theme; `gnome/greeter-extension` moves the accessibility menu to the top. They expect my folder layout and logo images that are not included, so adapt them rather than running them as they are. `optimise.sh` also disables crash dumps and the network wait at boot.
