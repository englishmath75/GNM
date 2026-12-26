# FIT ATELIER by EduStudio

Independent fictional fashion storefront separate from Motion Atelier / Pilates. Published demo: https://edustudio.kr/fashion-fit/. Includes a fictional catalog, local cart, camera/photo capture, Google GNM 3D face projection, and prerecorded AI fashion film.

## Personal AI video
Select an outfit, capture or select a portrait, select walk, sit, walk-and-sit, or turn, and explicitly consent. A single action starts the configured provider and polls for completion. The resulting media is displayed with playback controls. The local 3D fallback is not photorealistic and does not estimate actual garment fit; combined walk-and-sit maps to walk in the 3D fallback.

`server/fashion-fit.mjs` is the existing EduStudio Worker adapter. It imports the host's `isOwner` and `PLATFORM` from `studio.mjs` and requires D1 `DB` and static `ASSETS`. Configure `FIT_GEN_ENABLED=true` and `FIT_GEN_PROVIDER=google` or `higgsfield` with secrets on the server only.

- Google: `FIT_GOOGLE_PROJECT`, `FIT_GOOGLE_SERVICE_ACCOUNT_JSON`. Image then Veo video, one image and 8-second video.
- Higgsfield: `FIT_HF_KEY_ID`, `FIT_HF_KEY_SECRET`. Official upload and Muse Video reference-to-video API, one 10-second 720p video using portrait and garment references. Requires prepaid API funds distinct from consumer credits. Temporary provider uploads and output retention follow the provider policy.
- Owner access, same-origin POST, consent, input validation, and D1 one-job gates prevent unauthorized or duplicate paid requests. Uncertain submissions are not automatically repeated. The site does not store portraits or media in D1; only a job identifier and status.
- Credentials are not included. Production provider remains disabled until separately configured and successfully tested. Fixture tests verify the server contract, not actual generated quality. No guarantee of exact facial likeness, garment fidelity, or fit.

This is an educational/portfolio demo rather than a live merchant checkout. Public customer generation would require further privacy, moderation, budgets, access controls and operational validation.
