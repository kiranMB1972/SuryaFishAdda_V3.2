# audio-ready (V8.0) - sound first
Speaker = primary (visitors LISTEN). Microphone = optional (only for spoken commands). Read-only: counts audio devices with enumerateDevices; never touches the speech engine.
- No speaker: red note, text and captions carry everything.
- No microphone: calm note; tap and keys do everything.
Test: `npm run test:features` (hardware.test.mjs, access-parity).
