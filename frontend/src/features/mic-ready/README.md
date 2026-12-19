# mic-ready

Microphone without a question (V2.1). The real switch is outside the page: scripts/Edge_Mic_Allow.ps1 (Edge policy AudioCaptureAllowedUrls) and (V2.4) the launcher's first-start site permission in the app's own Edge profile. The old launcher flag --use-fake-ui-for-media-stream was removed in V2.4 because Edge showed a yellow 'unsupported command-line flag ... stability and security risks' bar. This folder only holds a one-time safety prime on the first tap. Not verifiable without real Edge; the screen-recording picker still asks (browser rule).


V7.3: `micCheck.js` counts the PC's audio inputs (no permission needed). None = `NoMicSticker.jsx` shows the red flashing "No default Microphone in current PC" (bottom-left) and the voice host does not listen (orb greyed). Tests: `micCheck.test.mjs`.
