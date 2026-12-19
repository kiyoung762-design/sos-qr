# 🚨 위급시 내위치 QR

위급한 순간, **켜자마자 내 위치 QR을 1초 만에** 띄워 가족·구조대에 공유하는 안전 유틸리티 PWA.
위치·사진·QR 생성이 모두 브라우저 안에서만 처리됩니다(서버 전송 0 · 서버비 0원 · 전 기능 무료).

- 라이브: https://kiyoung762-design.github.io/sos-qr/
- 저장소: https://github.com/kiyoung762-design/sos-qr

> ⚠️ 응급 시 119·112(EN: 911 / JA: 119·110) 직접 전화가 최우선입니다. 이 앱은 위치 공유 보조 도구입니다.

## 기능 (전부 무료 · 결제 UI 없음)

- **첫 실행 비차단 안내**: 보호자 0명일 때 `"비상 시 누구에게 보낼까요? 먼저 등록해 두세요 (최대 3명 · 기기에만 저장)"` 카드 → `저장하고 시작` / `나중에 하기 (바로 쓰기)`. `나중에 하기`·닫기 즉시 119·112·QR·상황 10종을 1초 만에 사용(다시 안 띄움).
- **위치 권한 즉시 요청 + 거부 안내 카드**: 앱 최초 로드 즉시 `watchPosition` 호출로 권한 팝업 요청. 권한 거부/위치 꺼짐 시 상단 빨간 카드(`위급 시 내 위치를 보내려면 위치 권한을 허용해 주세요` + 설정 1줄 안내 + `위치 다시 요청`).
- **실시간 GPS + 대형 위치 QR**: 위도·경도·정확도(±m)·시각 실시간 표시, 위치가 바뀌면 QR 자동 재생성.
- **KO / EN / JA 3개국어 + 국가별 긴급번호**: `?lang=ko|en|ja` → `localStorage` → `navigator.language`. 상단 `KO/EN/JA` 순환 버튼. 긴급 전화: KO `119 소방·구급`·`112 경찰`, EN `911 Emergency`(단일 초대형), JA `119 救急・消防`·`110 警察`.
- **지도/내비 선택**: KO `구글맵`·`카카오맵`·`네이버지도`·`카카오내비`(길안내 `https://map.kakao.com/link/to/긴급위치,lat,lng`) / EN·JA `Google Maps` 기본. QR은 100% 로컬 `vendor/qrcode.js`(MIT·UTF-8)로 생성.
- **위급 상황 10가지 원터치 멘트**: 2열×5행 그리드(재클릭 해제·언제든 전환·선택 시 시그널 레드 강조). 선택한 멘트가 **보호자 SMS 본문 최상단 · 위치 링크 복사 · 공유 text · 합본/카드 PNG 하단 배너** 4곳에 자동 반영(미선택 시 기본 `긴급 도움 요청! 현재 위치입니다.`).
- **보내기 2버튼 — 🔗 위치 링크+멘트 보내기 · ⚡ QR 카드 사진 보내기**:
  - `🔗 위치 링크+멘트 보내기`(텍스트 전용): 파일 없이 `navigator.share({ title, text })`만 호출 → 카카오톡·문자·메신저에서도 클릭 가능한 지도 URL + 상황 멘트 + 시각 + 좌표가 텍스트 100% 그대로 전달(안드로이드 카톡이 `files`와 함께 보낸 `text`를 버리는 문제 해결). 미지원 시 클립보드 자동 복사 + 토스트.
  - `⚡ QR 카드 사진 보내기`: 좌표 QR 카드 PNG(1080×1440)를 `files`+`text`로 즉시 공유. 공유 호출 직전(같은 유저 제스처 안) 지도 링크+멘트를 클립보드에 자동 복사해 두고, 성공 시 `"지도 링크가 복사됐어요! 카톡에 붙여넣기 해 주세요"` 토스트(카톡이 text를 버려도 붙여넣기 한 번이면 링크 전송 완료). 미지원 시 QR 카드 미리보기 + 위치 링크 복사 안내.
- **현장 사진 + 위치 QR 합본 (1080×1440 PNG)**: 카메라(`capture="environment"`)·앨범 → 상단 사진 + 하단 고대비 배너(상황 멘트 강조 · 촬영 시각 · GPS 좌표 6자리 · 정확도 ±m · 우측 흰 배경 대형 QR · 지도 링크). 미리보기 모달(고정 영문 파일명 `sos_qr_YYYYMMDD_HHMMSS.png`, PNG 매직 바이트 `89 50 4E 47` 검증, `revokeObjectURL` 60초 지연, data URL 미리보기, `공유하기`+`다운로드`+`📋 링크 복사` 버튼, QR·공유 팁 한 줄). 공유 시 `files:[PNG]`와 함께 `text`로 클릭 가능한 지도 링크·좌표·시각을 전송하면서, 호출 직전 클립보드에도 같은 링크+멘트를 자동 복사한다.
- **좌표 QR 카드만 저장·공유**: 사진 없이 1080×1440 QR 카드 즉시 생성.
- **보호자 비상 SMS 원터치**: 보호자 최대 3명(`localStorage`). 누르면 `sms:번호?body=상황 멘트+현재 위치(±m): URL / 시각: …` 문자 작성창 즉시 열기. `위치 링크 복사` 버튼.
- **원터치 긴급 전화**: 초대형 119/112(언어별 자동 전환) 버튼(`tel:`).
- **보조 신호 도구(기본 OFF 토글)**: `사이렌`·`호루라기`(Web Audio API), `화면 점멸`(흰/빨강 고휘도, 화면 탭·ESC로 즉시 종료).
- **위치 권한 거부/테스트 대비**: `광주 수완지구`(35.1905, 126.8240)·`서울역`(37.5547, 126.9707) 예시 체험, 수동 좌표 입력(붙여넣기 허용), `GPS 다시 찾기`.
- **PWA**: `manifest.json`, `sw.js` 오프라인 캐시, 오리지널 아이콘(딥 블랙 + 시그널 레드 핀 + QR 심볼).

## 구조

```
index.html · manifest.json · sw.js · .nojekyll
css/app.css           고대비 딥 다크 + 시그널 레드(#ff3b30) / 화이트
js/app.js             GPS · QR 렌더 · i18n(KO/EN/JA) · 상황 10종 · 합본 캔버스 · 문자·공유 · 사이렌/점멸
vendor/qrcode.js      qrcode-generator (MIT, 로컬 번들 · UTF-8)
icons/*               앱 아이콘 (192/512/maskable/apple-touch/favicon)
tools/make_icons.py   아이콘 생성 스크립트
tools/verify.py       Playwright 라이브 검증 (390×844 · GPS 모킹 · QR 실제 디코딩 · KO/EN/JA)
```

## 검증

```
python3 tools/verify.py https://kiyoung762-design.github.io/sos-qr/ /workspace/downloads [현장사진.jpg]
```

- 라이브 **184/184 PASS** (KO 4지도 QR 디코딩 · 상황 10종 반영 · 🔗 링크+멘트 텍스트 전용 공유 · ⚡ QR 카드 사진 공유 + 클립보드 자동 복사 · 미리보기 [📋 링크 복사] · 합본/카드 1080×1440 PNG 매직 바이트·PIL·실제 QR 디코딩 · EN 911·JA 119·110 · EN/JA 잔존 한글 0자 · 캐시 버전 v4 · 콘솔 오류 0 · HTTP 4xx/5xx 0 · 오프라인 PWA).
- 스크린샷: `downloads/sosqr-home.png` · `sosqr-card-preview.png` · `sosqr-situations.png` · `sosqr-guardian-tools.png` · `sosqr-card-only.png` · `sosqr-intro.png` · `sosqr-perm-card.png` · `sosqr-en.png` · `sosqr-en-card.png` · `sosqr-ja.png` · `sosqr-ja-card.png`
