# EduStudio GNM Body Web Preview

A self-contained Korean-language browser viewer adapted from the GNM Body web demo solver (upstream commit `69a73d4e70c0daacdb2af9e71cc8e52260868781`), with an original CPU triangle renderer. The original solver and model are Apache-2.0; see the repository LICENSE.

The viewer loads the official GNM geometry script from `https://google.github.io/GNM/body/assets/model/gnm_body_data.js?v=4.0` on demand. A network connection to this official host is required. It does not read cameras, user accounts, payments, or customer data. It renders actual 3D model geometry with a 2D canvas/z-buffer, does not require WebGL, and offers four illustrative poses, rotation, zoom, and motion preview. It is a technical preview rather than a real trainer or exercise/medical recommendation.

## Embed in a static website

Copy `viewer.html` to a static asset directory and embed it using a sandboxed iframe:

```html
<iframe title="GNM Body 3D preview" src="viewer.html" sandbox="allow-scripts" referrerpolicy="no-referrer" style="width:100%;height:570px;border:0"></iframe>
```

Use about 865 px height for narrow/mobile screens. Prefer lazy user-triggered loading so other site functions remain fast. The HTML includes a restrictive hash-based CSP for its bundled inline scripts and styles; regenerate the hashes before modifying those scripts/styles. To test independently, serve the file using a static HTTP server rather than uploading it as an active script into an unrelated main application.

Production example: https://edustudio.kr/immersive/slow-balance/#gnm-experience
