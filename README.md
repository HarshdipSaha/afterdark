# Afterdark

Afterdark is a first-person concert in the browser. Use the arrow keys or WASD to walk, drag or press Q and E to look around, and press Space to cheer. Phones have a walking pad and swipe-to-look controls.

## Run and build

```sh
npm ci
npm run dev
npm run build
```

The `dist` folder is ready to serve as a static site, including at a GitHub Pages repository subpath. Node 22.12 or newer is supported by this project's Vite version.

## Stage media

The default source is [The Chainsmokers at Ultra Melbourne 2026](https://www.youtube.com/watch?v=A5ERobJaS_0), with the [official EDC Las Vegas set](https://www.youtube.com/watch?v=3AQ_Srbe1lQ) as a backup when the first embed rejects playback. The YouTube player controls its own branding. Choreography uses published [Ultra](https://whatstheid.com/mix/youtube/A5ERobJaS_0/the-chainsmokers-live-at-ultra-melbourne-2026) and [EDC](https://whatstheid.com/mix/youtube/3AQ_Srbe1lQ/the-chainsmokers-live-at-edc-las-vegas-2026-official-full-set) section markers and estimated live-mix tempos.

To use a video you have permission to host, put it at `public/performance.mp4` before building. For a hosted file, set `VITE_PERFORMANCE_URL` in `.env.local` before building. The host must allow cross-origin video and audio access from the site. Local and hosted MP4s play directly on the 3D screen with no playback controls. Crowd cues for those sources respond to audio onsets in the browser.

## Credits

The crowd models were made with [Ara 3D Gen](https://github.com/olatunde85/3d-gen) from [CC0 MakeHuman assets](https://creativecommons.org/publicdomain/zero/1.0/). Some character animation data was obtained from [the CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/), created with funding from NSF EIA-0196217.

The stage portraits and field recordings are credited in the lobby. The crowd implementation draws on [Three.js instanced skinning examples](https://github.com/agargaro/instanced-mesh) and [Recast/Detour crowd avoidance](https://github.com/recastnavigation/recastnavigation).
