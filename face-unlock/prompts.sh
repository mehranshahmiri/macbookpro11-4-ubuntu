#!/bin/bash
# Face unlock for pop-up password windows (polkit) and `sudo -i`.  Run: sudo bash prompts.sh
set -euo pipefail
[ "$EUID" -eq 0 ] || { echo "Run with sudo."; exit 1; }
LINE='auth sufficient /lib/security/howdy/pam_howdy.so'

[ -e /etc/pam.d/polkit-1 ] || cp /usr/lib/pam.d/polkit-1 /etc/pam.d/polkit-1
for f in /etc/pam.d/polkit-1 /etc/pam.d/sudo-i; do
    grep -q pam_howdy "$f" || sed -i "/^@include common-auth/i $LINE" "$f"
    grep -q pam_howdy "$f" || { echo "Could not edit $f"; exit 1; }
done

# the polkit helper is sandboxed with no camera
mkdir -p /etc/systemd/system/polkit-agent-helper@.service.d
cat > /etc/systemd/system/polkit-agent-helper@.service.d/howdy.conf <<'CONF'
[Service]
PrivateDevices=no
DeviceAllow=char-video4linux rw
MemoryDenyWriteExecute=no
CONF
systemctl daemon-reload
echo "Pop-up prompts now try your face first."
