#!/bin/bash
# Face unlock on the lock screen only (not at login).  Run: sudo bash lockscreen.sh
set -euo pipefail
[ "$EUID" -eq 0 ] || { echo "Run with sudo."; exit 1; }
PAM=/etc/pam.d/gdm-password
GATE=/usr/local/sbin/howdy-if-logged-in

# Succeeds only when the user already has a desktop session, i.e. is unlocking.
cat > "$GATE" <<'GATE'
#!/bin/sh
[ -n "$PAM_USER" ] || exit 1
for s in $(loginctl list-sessions --no-legend | awk '{print $1}'); do
    info=$(loginctl show-session "$s" -p Name -p Type -p Class 2>/dev/null) || continue
    echo "$info" | grep -qxF "Name=$PAM_USER" || continue
    echo "$info" | grep -qxF "Class=user" || continue
    echo "$info" | grep -qxE "Type=(wayland|x11)" && exit 0
done
exit 1
GATE
chmod 755 "$GATE"

[ -e "$PAM.before-howdy" ] || cp -p "$PAM" "$PAM.before-howdy"
if ! grep -q pam_howdy "$PAM"; then
    sed -i "/^@include common-auth/i auth [success=ignore default=1] pam_exec.so quiet $GATE\nauth sufficient /lib/security/howdy/pam_howdy.so" "$PAM"
fi
grep -q pam_howdy "$PAM" && grep -qF "$GATE" "$PAM" || { echo "Could not edit $PAM"; exit 1; }
echo "Lock screen face unlock is on."
