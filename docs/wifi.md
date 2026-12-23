# Wi-Fi on kernel 7.0.0-48 (Broadcom BCM43602)

## What happened
On `7.0.0-48-generic` the card was detected, but Wi-Fi failed: the IOMMU blocked a DMA read by the card, then firmware commands and scans timed out.

```
DMAR: [DMA Read NO_PASID] Request device [03:00.0] fault addr 0xfff80000 [fault reason 0x06] PTE Read access is not set
brcmf_msgbuf_query_dcmd: Timeout on response for query command
brcmf_cfg80211_scan: scan error (-5)
```

Longer extract: [logs/wifi-7.0.0-48.txt](../logs/wifi-7.0.0-48.txt).

## It is a known Ubuntu bug
[Launchpad #2191149](https://bugs.launchpad.net/ubuntu/+source/linux/+bug/2191149). According to that report, a `brcmfmac` change that arrived in 7.0.0-45 caused it, and the fix is in **7.0.0-56**, which is now in `resolute-updates`.

**So try updating first.** I have not yet tested 7.0.0-56 on this laptop. At least one [related report](https://bugs.launchpad.net/ubuntu/+source/linux/+bug/2193781), on a different Broadcom chip, says 56 still failed for them.

## What I did: boot the older kernel
`7.0.0-30-generic` works on this laptop. Install it (with Ethernet, USB tethering or downloaded packages), then pin it.

```shell
sudo apt install linux-image-unsigned-7.0.0-30-generic linux-modules-7.0.0-30-generic linux-headers-7.0.0-30-generic   # what I have installed
grep -E "menuentry |submenu " /boot/grub/grub.cfg   # find the menu entry IDs
```

Put this in `/etc/default/grub.d/99-kernel-wifi.cfg`, using your own IDs:

```shell
GRUB_DEFAULT="gnulinux-advanced-<root-uuid>>gnulinux-7.0.0-30-generic-advanced-<root-uuid>"
```

Then run `sudo update-grub`, and hold the packages so they are not removed:

```shell
sudo apt-mark hold linux-image-unsigned-7.0.0-30-generic linux-modules-7.0.0-30-generic linux-firmware-broadcom-wireless
```

(Check the exact installed names with `dpkg -l 'linux-*7.0.0-30*'` and hold those.)

**Cost:** an old kernel misses security fixes. Treat this as temporary.

## Trying a newer kernel safely
`grub-reboot` boots another entry once only. If Wi-Fi works there, delete `99-kernel-wifi.cfg`, run `sudo update-grub`, and `apt-mark unhold` the packages.
