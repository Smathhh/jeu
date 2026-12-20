# Unity WebGL Hosting on Vercel (`/unity/`)

This repository is pre-configured to host a **Unity WebGL** build of **Atlas Rush 3D** on Vercel at:

- **Unity WebGL URL:** `https://kalimaplay.vercel.app/unity/`
- **Live Three.js WebGL Runner (installable on iPhone right now):** `https://kalimaplay.vercel.app/?play=runner`

---

## 1. Export WebGL from Unity

1. Install **Unity Hub** + **WebGL Build Support** module (recommended: Unity 2022.3 LTS or Unity 6 LTS).
2. Open your Unity project (`unity-atlas-rush/` or `unity-kinetix-runner/`).
3. Switch platform: **File → Build Settings → WebGL → Switch Platform**.
4. Configure **Project Settings → Player → WebGL**:
   - **Graphics APIs:** `WebGL 2`
   - **Compression Format:** `Brotli` (best size & speed; Vercel headers for `.br` and `.gz` are already configured)
   - **Decompression Fallback:** `Enabled` (recommended for maximum iPhone Safari compatibility)
   - **Texture Compression (iOS/Web):** `ASTC`
   - **Managed Stripping Level:** `Medium`
   - **Strip Engine Code:** `Enabled`
5. Build to a temporary folder named `AtlasRush` so Unity generates:
   - `Build/AtlasRush.loader.js`
   - `Build/AtlasRush.data.br`
   - `Build/AtlasRush.framework.js.br`
   - `Build/AtlasRush.wasm.br`

*(If you use Gzip instead of Brotli, change `"compression": "br"` to `"compression": "gz"` in `unity/build-config.json`. For uncompressed builds, set `"compression": ""`.)*

---

## 2. Deploy to Vercel

1. Copy the exported `Build/` files into:
   ```
   unity/Build/
   ```
   (And if your project has `StreamingAssets/`, copy it to `unity/StreamingAssets/`.)
2. Commit and push to `main`:
   ```powershell
   git add unity/Build unity/build-config.json
   git commit -m "feat(unity): upload Atlas Rush 3D WebGL build"
   git push origin main
   ```
3. Vercel automatically deploys with the headers already configured in `vercel.json`:
   - `Cross-Origin-Opener-Policy: same-origin`
   - `Cross-Origin-Embedder-Policy: require-corp`
   - `Cross-Origin-Resource-Policy: same-origin`
   - `Content-Encoding: br` / `gzip` + `Content-Type: application/wasm` + immutable caching for `unity/Build/*`

---

## 3. Install on iPhone (Safari)

1. Open **Safari** on your iPhone and go to:
   - `https://kalimaplay.vercel.app/?play=runner` (live right now), or
   - `https://kalimaplay.vercel.app/unity/` (once your Unity WebGL build is uploaded)
2. Tap the **Share** icon → **Add to Home Screen** → **Add**.
3. Launch **KalimaPlay** / **Atlas Rush** from your iPhone Home Screen in fullscreen portrait mode with the native PNG icon (`apple-touch-icon.png`).

> **Note:** `unity/index.html` caps `devicePixelRatio` at `2` to prevent iPhone Safari WebGL out-of-memory reloads.
