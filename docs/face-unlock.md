# Face unlock with Howdy

Howdy 3.0.2 with the ordinary FaceTime HD camera.

**This is convenience, not strong security.** There is no infrared or depth sensor, so a good photo could fool it.

| Script (run with sudo, in this order) | Does |
|---|---|
| `setup.sh` | Face unlock for `sudo` only. Expects the Howdy `.deb` in `pkg/` (not included) |
| `lockscreen.sh` | Lock screen, not login (not yet tried on the real lock screen) |
| `prompts.sh` | Pop-up password windows and `sudo -i`. This loosens the sandbox of the polkit helper |
| `popup-key.sh` | Pop-ups use your face only after Cmd+Space, F, so a program cannot get admin rights just because you are looking at the screen |

`setup.sh undo` removes it. The camera path inside is specific to this model. Keep a root shell open while changing PAM files.
