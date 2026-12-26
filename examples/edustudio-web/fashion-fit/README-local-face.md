# FIT ATELIER — browser-local face fitting

The user's selfie stays in the browser. Face analysis uses TensorFlow.js 4.22.0, MediaPipe FaceMesh 1.0.6 and MediaPipe Face Detection 1.0.3 (CPU backend). The 468-landmark canonical mesh maps source-face pixels to precomputed target landmarks with barycentric texture mapping, feathered boundaries and limited color matching. The actual output is a locally encoded video or JPEG with an AI-composite label. No paid API, account login, or image upload is required. This is not a generative clothing model, identity guarantee, or body-size estimation. The existing blazer clip starts seated, stands and walks; its face leaves the frame after about 3 seconds. Only blazer full and seated clips have video support; catalog stills and GNM 3D remain available for all three products. Other products require their own video and landmarks.

## Reproduce
Run `python3 scripts/setup_face_runtime.py` to obtain the exact pinned public runtime assets and verify SHA-256. Serve this folder over HTTPS/localhost (do not open file://). Existing catalog images and prerecorded video are used unchanged. For regenerating tracks, use Python 3 with `mediapipe==0.10.21` and OpenCV; run `python scripts/build_track.py` and `python scripts/build_looks.py`. The installer obtains the original offline MediaPipe task file for these two build scripts; it is not loaded in the customer browser. The published site already hosts the runtime assets locally.
 
## Privacy and licensing
No source image or synthesized output is stored on the server; the customer may explicitly download the result. Face landmarks are computed in memory. Existing site infrastructure and customer internet/device resources are still required; no per-generation provider fee. Source implementations / packages: [TensorFlow.js](https://github.com/tensorflow/tfjs), [TensorFlow.js Models](https://github.com/tensorflow/tfjs-models), [MediaPipe](https://github.com/google-ai-edge/mediapipe), Apache-2.0; see face-model/LICENSE.txt and upstream package notices. The model artifacts are Google's MediaPipe TF Hub distributions; verify applicable model terms for any future redistribution or commercial production. Catalog media is existing fictional AI-generated material. A real customer's identity, body or garment fit cannot be verified with this technique.

## Fixed-frame encoding (v59)
When WebCodecs VP8 encoding is supported, original 24fps frame sheets are processed in order and a WebM file is assembled with webm-muxer 5.1.4 (MIT; vendor notice included). The 141-frame full clip has 73 visible-face target frames. The seated cut is approximately 2.4 seconds. No frames with missing faces are invented. On browsers without the fixed-frame encoder, the MediaRecorder compatibility path remains available; it may have lower frame rates. To reproduce the deployed frame sheets from the existing original video, run `python scripts/build_atlases.py` after installing the runtime and Python OpenCV. All assets needed by the live site are already hosted there; GitHub contains code, source track data and reproducible build steps rather than duplicating large generated frame sheets or third-party model weights.

## v60: 상품별 영상 등록과 얼굴 안전 프레임
- 브라우저 내부 얼굴 합성을 유지합니다. 고객 셀피 전송, 외부 유료 API 호출 없음.
- `catalog-video-v60.js`가 상품별 원본, 얼굴 좌표, 프레임시트, 동작 구간을 선언합니다.
- `scripts/prepare_catalog_clip.py`는 새 무음 영상에 대한 24fps 변환, 모든 프레임 얼굴 추적 검증, 프레임시트와 설정을 생성합니다. 검출이 누락되면 등록을 거부합니다. 별도로 의상, 자연스러운 동작, 머리·발이 실제로 화면 안에 있는지 육안 검사해야 합니다.
- 현재 블레이저 원본의 첫 64프레임(2.667초, 착석 장면)만 제공됩니다. 기존 5.875초 원본은 보관되지만 걷는 동안 머리가 화면을 벗어나므로 개인화 영상에서 제외했습니다.
- 니트와 오버셔츠는 새로운 실사 영상 파일이 검증될 때까지 사진·3D 모드만 제공됩니다. 인증되지 않은 얼굴 없는 영상을 실사 피팅으로 표시하지 않습니다.
