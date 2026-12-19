# Feature: device-sense (V6.0)
Which device opened port 8093: **phone, tablet, laptop or desktop** (a laptop has a battery), and also a phone in "desktop site" mode. It also tells whether this browser can listen (Edge on phones cannot).
`classify()` is pure and tested. `applyDeviceClasses()` marks `<html>` with `dev-phone / dev-tablet / dev-laptop / dev-desktop / dev-pc`, for sizes (`device-sense.css`). Used by one-tab (the server log names the device once) and by voice-pick.
