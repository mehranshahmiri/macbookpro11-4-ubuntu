#!/bin/bash
set -euo pipefail
B=$1 H=$2
K=/var/backups/hackintosh; mkdir -p $K
keep() { [ -e "$K/$(basename "$1")" ] || cp -a "$1" "$K/"; }
for f in /etc/gdm3/greeter.dconf-defaults /etc/issue /etc/issue.net /etc/os-release; do keep $f; done
keep /boot/initrd.img-$(uname -r)

cat > $K/undo.sh <<U
#!/bin/sh
cp $K/greeter.dconf-defaults /etc/gdm3/greeter.dconf-defaults
cp $K/issue $K/issue.net /etc/
ln -sf ../usr/lib/os-release /etc/os-release
update-alternatives --remove gdm-theme.gresource /usr/local/share/hackintosh/gdm.gresource
update-alternatives --remove default.plymouth /usr/share/plymouth/themes/hackintosh/hackintosh.plymouth
rm -f /usr/local/share/wayland-sessions/ubuntu.desktop /usr/local/share/applications/gnome-ubuntu-panel.desktop
update-initramfs -u -k $(uname -r)
U
chmod +x $K/undo.sh

# logos and fonts the login screen can read
install -Dm644 $B/png/login-logo.png /usr/local/share/hackintosh/login-logo.png
install -Dm644 $B/png/hackintosh-logo.svg /usr/share/icons/hicolor/scalable/apps/hackintosh-logo.svg
gtk-update-icon-cache -f -q /usr/share/icons/hicolor
mkdir -p /usr/local/share/fonts /usr/local/share/icons
cp -r $H/.local/share/fonts/SF-Pro /usr/local/share/fonts/
cp -r $H/.local/share/icons/WhiteSur-cursors /usr/local/share/icons/
chmod -R a+rX /usr/local/share/fonts /usr/local/share/icons; fc-cache -f

# names
sed -i 's/^LOGO=.*/LOGO=hackintosh-logo/' /etc/os-release
echo 'Hackintosh \n \l' > /etc/issue
echo 'Hackintosh' > /etc/issue.net
for f in wayland-sessions/ubuntu.desktop applications/gnome-ubuntu-panel.desktop; do
  install -Dm644 /usr/share/$f /usr/local/share/$f
  sed -i '/^Name\(\[.*\]\)\?=/s/Ubuntu/Hackintosh/' /usr/local/share/$f
done

# login screen
install -Dm644 $B/gdm.gresource /usr/local/share/hackintosh/gdm.gresource
update-alternatives --install /usr/share/gnome-shell/gdm-theme.gresource gdm-theme.gresource /usr/local/share/hackintosh/gdm.gresource 5
update-alternatives --set gdm-theme.gresource /usr/local/share/hackintosh/gdm.gresource
grep -q '^# hackintosh' /etc/gdm3/greeter.dconf-defaults || cat >> /etc/gdm3/greeter.dconf-defaults <<G
# hackintosh
[org/gnome/login-screen]
logo='/usr/local/share/hackintosh/login-logo.png'
[org/gnome/desktop/interface]
font-name='SF Pro Text 11'
cursor-theme='WhiteSur-cursors'
G

# boot splash
P=/usr/share/plymouth/themes/hackintosh
mkdir -p $P; cp /usr/share/plymouth/themes/spinner/*.{png,svg} $P/ 2>/dev/null || true
rm -f $P/bgrt-fallback.png; cp $B/png/watermark.png $P/watermark.png
sed -e 's/^Name.*=.*//; s/^Description.*=.*//; s/^\[Plymouth Theme\]/[Plymouth Theme]\nName=Hackintosh/' \
    -e "s|^ImageDir=.*|ImageDir=$P|; s/^WatermarkVerticalAlignment=.*/WatermarkVerticalAlignment=.45/; s/^VerticalAlignment=.*/VerticalAlignment=.65/; s/^UseFirmwareBackground=.*/UseFirmwareBackground=false/" \
    /usr/share/plymouth/themes/bgrt/bgrt.plymouth | cat -s > $P/hackintosh.plymouth
update-alternatives --install /usr/share/plymouth/themes/default.plymouth default.plymouth $P/hackintosh.plymouth 200
update-alternatives --set default.plymouth $P/hackintosh.plymouth
update-initramfs -u -k $(uname -r)
lsinitramfs /boot/initrd.img-$(uname -r) | grep -E 'themes/hackintosh/(watermark|hackintosh)|two-step.so'
