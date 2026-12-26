# Motion Atelier v2 · EduStudio

Production demonstration: https://edustudio.kr/immersive/slow-balance/#gnm-experience

## What it does
- Renders real Google GNM Body geometry (37,105 vertices) in a CPU rasterizer, without a GPU or paid API.
- Provides three authored motion sequences, an 8-second scrubber, half-speed playback, 360° rotation, automatic rotation and zoom.
- Applies five illustrative activewear surface-colour treatments to the deforming body mesh. These are colour visualizations, not physical garments, sizing, cloth simulation or medical/exercise guidance.
- Sends the selected colour option or class category to the host site only when the visitor selects an action. The example is a fictitious product and class flow; no transaction or real booking is performed.
- Uses the upstream GNM solver extracted from commit 69a73d4e70c0daacdb2af9e71cc8e52260868781 (Apache-2.0; root LICENSE). Official geometry is fetched at runtime from google.github.io/GNM/body/assets/model/gnm_body_data.js?v=4.0.

## Reuse
Serve this folder via static HTTP(S). Open embed-example.html (a small host integration) or embed viewer.html in a sandboxed iframe with allow-scripts only, no referrer, and initial height 620px (mobile ~860px). The viewer publishes its size with edustudio-gnm-size. Always validate event.source against iframe.contentWindow and validate message values before changing the host. Events:
- edustudio-gnm-size: numeric height 300–1600.
- edustudio-gnm-class: classType: flow | align | rest.
- edustudio-gnm-color: color: forest | sand | rose | blue | onyx.
- Host may send edustudio-gnm-clear to reset the selection message.

The standalone viewer uses bundled JavaScript/CSS and hash-based Content Security Policy. Edit viewer.js, viewer.css and viewer.template.html, then run Python 3 build-viewer.py to regenerate viewer.html. section.js and section.css are the production host integration, requiring corresponding page element IDs. For the minimal sample, use embed-example.html.

Verified on desktop browser, with a 390px embedded mobile-width preview and with the public production page. Performance varies with device and model download network. No physical-device compatibility or garment-fit claims.
