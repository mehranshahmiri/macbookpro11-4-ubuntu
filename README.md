# Ubuntu 26.04 on a MacBook Pro (Retina, 15-inch, Mid 2015), with a Big Sur look

How I moved a **MacBookPro11,4** from macOS to Ubuntu, fixed the hardware problems, and made it feel like a Mac again.

| Part | Detail |
|---|---|
| Laptop | Apple MacBook Pro 15-inch, Mid 2015 (`MacBookPro11,4`) |
| Processor / memory | Intel Core i7-4770HQ, 16 GB |
| SSD | Original Apple SSD replaced with a 256 GB NVMe (WD PC SN740) on an adapter |
| Wi-Fi | Broadcom BCM43602 (`14e4:43ba`) |
| System | Ubuntu 26.04, GNOME 50 on Wayland |

## Guides
- [Wi-Fi: broken on kernel 7.0.0-48, and the fix](docs/wifi.md)
- [The look: theme, top bar, Spotlight, login screen](docs/looks.md)
- [NVMe SSD, camera, keyboard and trackpad](docs/hardware-and-keys.md)
- [Face unlock](docs/face-unlock.md)

## Before you copy anything
These files are from one machine and are shared as a record, not as an installer. Read a script before running it, especially the ones that need `sudo`: they edit boot, login and password settings. Keep a second way to boot.

Apple's logo, fonts and wallpapers are not included. This project is not affiliated with Apple or Canonical.
