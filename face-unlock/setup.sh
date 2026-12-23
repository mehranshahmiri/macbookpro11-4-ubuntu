#!/bin/bash
# Howdy face unlock for sudo only.  Run: sudo bash ~/howdy-setup/setup.sh [undo]
set -euo pipefail
[ "$EUID" -eq 0 ] && [ -n "${SUDO_USER:-}" ] || { echo "Run with sudo from your own account."; exit 1; }
DIR=$(cd "$(dirname "$0")" && pwd)
DEB=$DIR/pkg/howdy_3.0.2_amd64.deb
PAM=/etc/pam.d/sudo
MOD=/lib/security/howdy/pam_howdy.so

if [ "${1:-}" = undo ]; then
    sed -i '\#pam_howdy\.so#d' "$PAM"
    sed -i '\#pam_howdy\.so\|howdy-if-logged-in#d' /etc/pam.d/gdm-password
    rm -f /usr/local/sbin/howdy-if-logged-in
    rm -f /usr/local/sbin/howdy-arm /usr/local/sbin/howdy-if-armed
    sed -i '/howdy-arm/d' /etc/keyd/default.conf
    systemctl restart keyd
    rm -f /etc/pam.d/polkit-1 /etc/systemd/system/polkit-agent-helper@.service.d/howdy.conf
    sed -i '\#pam_howdy\.so#d' /etc/pam.d/sudo-i
    systemctl daemon-reload
    apt-get remove -y howdy
    echo "Removed. sudo uses your password only."
    exit 0
fi

# The package enables face unlock for every login by default; keep that off.
global_off() { [ ! -f /usr/share/pam-configs/howdy ] || pam-auth-update --disable howdy; }
trap global_off EXIT

echo "6c48fea3e231bb2a397169fe817a13295ac515e56e51a6df341cfdd4f1822d47  $DEB" | sha256sum -c - || { echo "Package checksum mismatch."; exit 1; }

apt-get update
apt-get install -y --no-install-recommends "$DEB" libopenblas-dev liblapack-dev v4l-utils
global_off
! grep -q pam_howdy /etc/pam.d/common-auth || { echo "Global face unlock is still on; stopping."; exit 1; }

cd /etc/howdy/dlib-data
[ -f shape_predictor_5_face_landmarks.dat ] && [ -f dlib_face_recognition_resnet_model_v1.dat ] || bash ./install.sh

howdy set device_path /dev/v4l/by-path/pci-0000:04:00.0-video-index0

[ "${1:-}" != install ] || { echo "Installed. Face not yet enrolled."; exit 0; }

echo; echo ">>> Look straight at the camera, in good light."
sleep 3
howdy -U "$SUDO_USER" -y add

[ -e /etc/pam.d/sudo.before-howdy ] || cp -p "$PAM" /etc/pam.d/sudo.before-howdy
if ! grep -q pam_howdy "$PAM"; then
    sed -i "/^@include common-auth/i auth sufficient $MOD" "$PAM"
fi
grep -q pam_howdy "$PAM" || { echo "Could not edit $PAM"; exit 1; }
echo; echo "Done. Test with:  sudo -k; sudo true"
