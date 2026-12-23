set -e
B=$1; K=/var/backups/hackintosh; F=/etc/gdm3/greeter.dconf-defaults
D=/usr/local/share/gnome-shell/extensions/hackintosh-greeter@local
cp --update=none $F $K/greeter.dconf-defaults.before-a11y
install -Dm644 -t $D $B/hackintosh-greeter@local/*
grep -q hackintosh-greeter $F || cat >> $F <<G
[org/gnome/shell]
enabled-extensions=['hackintosh-greeter@local']
[org/gnome/desktop/a11y]
always-show-universal-access-status=true
G
sed -i "s|^logo=.*|logo=''|" $F
grep -q hackintosh-greeter $K/undo.sh || echo "rm -rf $D" >> $K/undo.sh
T=$(mktemp -d); mkdir $T/d; cp $F $T/d/00; dconf compile $T/db $T/d && echo "login settings compile ok"; rm -rf $T
sed -n '/^# hackintosh/,$p' $F; ls $D
