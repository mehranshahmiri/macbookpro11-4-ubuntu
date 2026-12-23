#!/bin/bash
# Pop-up prompts use your face only after Cmd+Space, F.  Run after prompts.sh: sudo bash popup-key.sh
set -euo pipefail
[ "$EUID" -eq 0 ] || { echo "Run with sudo."; exit 1; }
PAM=/etc/pam.d/polkit-1
KEYD=/etc/keyd/default.conf

# run by keyd (as root) on the key press; ordinary programs cannot write /run
printf '#!/bin/sh\ntouch /run/howdy-armed\n' > /usr/local/sbin/howdy-arm
# succeeds only if the keys are pressed while this prompt is waiting
cat > /usr/local/sbin/howdy-if-armed <<'GATE'
#!/bin/sh
start=$(date +%s%N)
i=0
while [ $i -lt 25 ]; do
    t=$(date -r /run/howdy-armed +%s%N 2>/dev/null) && [ "$t" -gt "$start" ] && exit 0
    sleep 0.2
    i=$((i+1))
done
exit 1
GATE
chmod 755 /usr/local/sbin/howdy-arm /usr/local/sbin/howdy-if-armed

if ! grep -q howdy-if-armed "$PAM"; then
    sed -i '/pam_howdy\.so/i auth optional pam_echo.so For face unlock press Cmd+Space, F now (or wait to type your password)\nauth [success=ignore default=1] pam_exec.so quiet /usr/local/sbin/howdy-if-armed' "$PAM"
fi
grep -q howdy-if-armed "$PAM" || { echo "Could not edit $PAM"; exit 1; }

[ -e "$KEYD.before-howdy" ] || cp -p "$KEYD" "$KEYD.before-howdy"
grep -q howdy-arm "$KEYD" || sed -i '/^\[cmd+cmdspace\]/a f = command(/usr/local/sbin/howdy-arm)' "$KEYD"
K=$(command -v keyd || command -v keyd.rvaiya)
if ! "$K" check "$KEYD"; then cp -p "$KEYD.before-howdy" "$KEYD"; echo "Keyboard config rejected; restored."; exit 1; fi
"$K" reload
