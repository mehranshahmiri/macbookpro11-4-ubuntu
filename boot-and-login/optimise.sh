set -e
K=/var/backups/hackintosh
C=/etc/keyd/default.conf
cp --update=none $C $K/keyd.before-fkeys
grep -q '^scale = ' $C || sed -i '/^\[main\]$/a scale = macro(leftmeta)\ndashboard = M-a' $C
keyd.rvaiya reload

# terminals need different delete keys; only these two fixed modes are allowed without a password
cat > /usr/local/sbin/hackintosh-keys <<'H'
#!/bin/sh
case "$1" in
  terminal) exec /usr/bin/keyd.rvaiya bind 'alt.backspace = A-backspace' 'cmd.backspace = C-u' ;;
  gui) exec /usr/bin/keyd.rvaiya bind reset ;;
esac
exit 2
H
chmod 755 /usr/local/sbin/hackintosh-keys
echo "$SUDO_USER"' ALL=(root) NOPASSWD: /usr/local/sbin/hackintosh-keys terminal, /usr/local/sbin/hackintosh-keys gui' > /tmp/hk.$$
visudo -cqf /tmp/hk.$$ && install -m440 /tmp/hk.$$ /etc/sudoers.d/hackintosh-keys; rm /tmp/hk.$$
sleep 1; /usr/local/sbin/hackintosh-keys terminal && echo "terminal mode ok"; /usr/local/sbin/hackintosh-keys gui && echo "gui mode ok"

# boot wait and crash-dump memory
systemctl disable NetworkManager-wait-online.service 2>&1 | tail -1
systemctl disable kdump-tools.service 2>&1 | tail -1
echo 'GRUB_CMDLINE_LINUX_DEFAULT="$(echo "$GRUB_CMDLINE_LINUX_DEFAULT" | sed "s/ *crashkernel=[^ ]*//")"' > /etc/default/grub.d/zz-hackintosh-no-crashkernel.cfg
cp --update=none /boot/grub/grub.cfg $K/grub.cfg
update-grub 2>&1 | tail -2
grep -c crashkernel /boot/grub/grub.cfg || true
grep -m1 -E '^\s*linux\s' /boot/grub/grub.cfg; grep -E 'set default="gnulinux' /boot/grub/grub.cfg
