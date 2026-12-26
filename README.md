# Animated Messages
Type a message, pick an animation, press Copy, paste it in any chat. The message travels as a GIF (or a short video).

Start: `node tools/serve.mjs`, then open http://localhost:8280

- `app/animations.js`: colours, letter styles and all animations. Add one line to `ANIMATIONS` to add an animation.
- `app/worker.js`: makes the GIF and the MP4 in the background.
- `tools/serve.mjs`: local server; puts the file on the Windows clipboard (a web page cannot do that alone).
- `NO_CLIPBOARD=1 PORT=8281 node tools/serve.mjs`: test copy that never touches the clipboard.
