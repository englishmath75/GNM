# FIT ATELIER by EduStudio

Independent fictional fashion storefront, separate from Motion Atelier / Pilates. Published demo: https://edustudio.kr/fashion-fit/. Includes sample catalog, size and local cart, camera/photo capture, client-side GNM body mesh with approximate face projection, walk/sit/rotate motion and 8-second local recording. Garments are illustrative colors, not garment simulation. Product/model photos are fictional AI-generated demo images and included in assets. Face photos are never written to GitHub, localStorage or the server by the local renderer.

## Browser demo
Serve this directory on HTTPS to use the selfie camera. The browser loads the original public Google GNM body model from google.github.io; its solver is distributed with the included Apache-2.0 license. The inline viewer sandbox excludes network access other than the official model script. Video recording depends on MediaRecorder/canvas capture support.

## Optional paid provider
`server/fashion-fit.mjs` is a Google Vertex AI adapter for the existing EduStudio Worker. Import fashionFitApi and route only /api/fashion-fit/ to it. It imports the host's existing isOwner and PLATFORM from studio.mjs. Never commit service-account keys. Server bindings: FIT_GEN_ENABLED (false by default), FIT_GOOGLE_PROJECT, FIT_GOOGLE_SERVICE_ACCOUNT_JSON (secret), DB (D1), ASSETS. The trial gates requests to the authenticated owner and trusted host origin, requires consent, and allows one image and one video in D1; no portraits or generated media persisted. The actual provider is NOT enabled or validated until credentials and a paid test are authorized. It is not suitable for public production use without further security, moderation, quota, privacy, and rights review.

Front and backend are distinct: local 3D output does not represent real body fit, photo-real try-on or fabric physics. The real Google image/video provider requires separate account/credentials. This storefront is an educational/portfolio demo, not a real merchant checkout.
