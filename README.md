# Animated Messages
Type a message, pick an animation, press Copy, paste it in any chat. The message travels as a GIF (or a short video).

Online: https://textanimator-one.vercel.app/ (Vercel publishes the `app` folder from every push to `main`; see `vercel.json`). Phones get Share (a short video: a GIF shared from a web page stood still in WhatsApp), a PC gets Save video. Messages never leave the visitor's device.

On this PC: `node tools/serve.mjs`, then open http://localhost:8280

- `app/animations.js`: colours, letter styles and all animations. Add one line to `ANIMATIONS` to add an animation.
- `app/worker.js`: makes the GIF and the MP4 in the background.
- `tools/serve.mjs`: local server; puts the file on the Windows clipboard (a web page cannot do that alone).
- `NO_CLIPBOARD=1 PORT=8281 node tools/serve.mjs`: test copy that never touches the clipboard.
- On a PC, Copy uses a short video: WhatsApp there turns a pasted GIF into a still picture. "Copy as GIF" is for email, Telegram and so on.
- `android/` + `node tools/build-android.mjs`: the Android app (`release/Animated-Messages-<version>.apk`, Android 10 and newer, no permissions). Raise `version` in package.json for every update.
- `signing/` holds the Android key and its password. Git never sees it. Keep a backup: without it the app cannot be updated.
