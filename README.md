# 🚨 위급시 내위치 QR

위급한 순간, **켜자마자 내 위치 QR을 1초 만에** 띄워 가족·구조대에 공유하는 안전 유틸리티 PWA.
위치·사진·QR 생성이 모두 브라우저 안에서만 처리됩니다(서버 전송 0 · 서버비 0원).

- 라이브: https://kiyoung762-design.github.io/sos-qr/
- 저장소: https://github.com/kiyoung762-design/sos-qr

> ⚠️ 응급 시 119·112 직접 전화가 최우선입니다. 이 앱은 위치 공유 보조 도구입니다.

## 기능 (전부 무료 · 결제 UI 없음)

- **실시간 GPS + 대형 위치 QR**: `navigator.geolocation.watchPosition`(high accuracy)으로 위도·경도·정확도(±m)·시각을 실시간 표시하고, 위치가 바뀌면 QR을 자동으로 다시 그립니다.
- **지도 앱 선택 칩 3종**: `구글맵` · `카카오맵` · `네이버지도` — 선택 즉시 해당 지도 표준 URL로 로컬 QR 재생성
  - `https://maps.google.com/?q=lat,lng`
  - `https://map.kakao.com/link/map/긴급위치,lat,lng`
  - `https://map.naver.com/p/search/lat,lng`
- **100% 로컬 QR 생성**: MIT 라이선스 `qrcode-generator`(Kazuhiko Arase)를 `vendor/qrcode.js`에 번들 — 외부 이미지 API 0, 오프라인에서도 생성.
- **위치 권한 거부/테스트 대비**: `광주 수완지구`(35.1905, 126.8240) · `서울역`(37.5547, 126.9707) 예시 체험 버튼과 수동 좌표 입력.
- **현장 사진 + 위치 QR 합본 (1080×1440 PNG)**: 카메라 촬영(`capture="environment"`) 또는 앨범 선택 → 상단 현장 사진 + 하단 고대비 배너(`위급 위치 기록` · 촬영 시각 `YYYY-MM-DD HH:MM:SS` · GPS 좌표 6자리 · 정확도 `±Nm` · 우측 대형 흰 배경 QR).
  - 저장 미리보기 모달: 고정 영문 파일명 `sos_qr_YYYYMMDD_HHMMSS.png`, PNG 매직 바이트(`89 50 4E 47`) 검증, `revokeObjectURL` 60초 지연, data URL 미리보기, `공유하기`(`navigator.share`) + `다운로드`.
  - **공유 시 클릭 링크 동시 전달**: PNG는 하이퍼링크가 안 되므로 `navigator.share`에 `files: [pngFile]`과 함께 `text`로 `🚨 긴급 위치 기록 / 시각 / 좌표(±m) / 지도 바로 열기: URL`을 넣어 보냅니다(받는 사람이 바로 누를 수 있는 링크). 미리보기 모달에 `카톡·갤러리에서 QR을 길게 누르면 바로 지도가 열려요. 공유 시 클릭 링크도 함께 전송돼요.` 팁 한 줄.
- **좌표 QR 카드만 저장·공유**: 사진 없이도 1080×1440 QR 카드 즉시 생성.
- **보호자 비상 SMS 원터치**: 보호자 최대 3명(`localStorage`에 이름·전화번호 저장). 누르면 `sms:번호?body=긴급 도움 요청! 현재 위치(±Nm): [지도URL] / 시각: [시각]` 문자 작성창이 바로 열리고, `위치 링크 복사` 버튼도 제공.
- **원터치 긴급 전화**: 초대형 `119 소방·구급`(`tel:119`) · `112 경찰`(`tel:112`) 버튼.
- **보조 신호 도구(기본 OFF 토글)**: `사이렌` · `호루라기`(Web Audio API), `화면 점멸`(흰/빨강 고휘도, 화면을 탭하면 즉시 종료).
- **PWA**: `manifest.json`, `sw.js` 오프라인 캐시, 오리지널 아이콘 세트(딥 블랙 + 시그널 레드 핀 + QR 심볼).

## 구조

```
index.html · manifest.json · sw.js · .nojekyll
css/app.css           고대비 딥 다크 + 시그널 레드(#ff3b30) / 화이트
js/app.js             GPS · QR 렌더 · 합본 캔버스 · 보호자 문자 · 사이렌/점멸
vendor/qrcode.js      qrcode-generator (MIT, 로컬 번들 · UTF-8)
icons/*               앱 아이콘 (192/512/maskable/apple-touch/favicon)
tools/make_icons.py   아이콘 생성 스크립트
tools/verify.py       Playwright 라이브 검증 (390×844 · GPS 모킹 · QR 실제 디코딩)
```

## 검증

```
python3 tools/verify.py https://kiyoung762-design.github.io/sos-qr/ /workspace/downloads
```
