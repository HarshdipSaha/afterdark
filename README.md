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

The stage plays the full 1080p Ultra Melbourne 2026 recording. The original MP4 is stored in the `afterdark-media-v1` GitHub release and delivered by the Cloudflare Worker in `media-worker/`. The Worker streams the file with byte-range and CORS headers so the browser can seek to chapter markers and render the video as a WebGL texture. GitHub Actions builds the Pages site with the `AFTERDARK_MEDIA_URL` repository variable, which holds the public HTTPS URL of that endpoint.

For development, put a video you have permission to host at `public/performance.mp4`. To point the app at another hosted MP4, set `VITE_PERFORMANCE_URL` in `.env.local` before building. That host must allow cross-origin video and audio access from the site. The file plays on the 3D screen without playback controls, and the crowd responds to audio onsets in the browser.

## Credits

The crowd models were made with [Ara 3D Gen](https://github.com/olatunde85/3d-gen) from [CC0 MakeHuman assets](https://creativecommons.org/publicdomain/zero/1.0/). Some character animation data was obtained from [the CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/), created with funding from NSF EIA-0196217.

The stage portraits and field recordings are credited in the lobby. The crowd implementation draws on [Three.js instanced skinning examples](https://github.com/agargaro/instanced-mesh) and [Recast/Detour crowd avoidance](https://github.com/recastnavigation/recastnavigation).
