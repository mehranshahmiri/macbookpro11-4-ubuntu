# NVMe SSD, camera, keyboard and trackpad

## NVMe SSD on an adapter
I saw DMAR faults and very slow random reads. Turning off Host Memory Buffer fixed both: copy `system/99-nvme-hmb.cfg` to `/etc/default/grub.d/`, then run `sudo update-grub`.

```
nvme.max_host_mem_size_mb=0
```

## Camera
The FaceTime HD camera needs the community [facetimehd](https://github.com/patjak/facetimehd) driver (0.7.0.1 here, through DKMS) and [its firmware](https://github.com/patjak/facetimehd-firmware).

## Mac-style keyboard
Uses [keyd](https://github.com/rvaiya/keyd). `system/keyd.conf` goes to `/etc/keyd/default.conf`. Command acts as Ctrl, with Mac exceptions: Cmd+Space, Cmd+Tab, Cmd+Q, Cmd+arrows, Option+arrows, screenshots, F3 and F4.

It applies to every keyboard. Emergency stop: hold Backspace+Escape+Enter. F3, F4, Option/Cmd+Backspace and the pinch gestures are configured but I have not yet tested them by hand.
