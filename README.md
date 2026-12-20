# 🚨 위급시 내위치 링크

위급한 순간, **켜자마자 내 위치 링크를 1초 만에** 가족·구조대에 보내는 안전 유틸리티 PWA.
위치·사진·QR 생성이 모두 브라우저 안에서만 처리됩니다(서버 전송 0 · 서버비 0원 · 전 기능 무료).

- 라이브: https://kiyoung762-design.github.io/sos-qr/ (저장소 주소 `sos-qr` 유지)
- 저장소: https://github.com/kiyoung762-design/sos-qr
- 앱 이름: KO **위급시 내위치 링크** · EN **SOS My Location Link** · JA **緊急・現在地リンク**

> ⚠️ 응급 시 119·112(EN: 911 / JA: 119·110) 직접 전화가 최우선입니다. 이 앱은 위치 공유 보조 도구입니다.

## 첫 화면 — 「QR보다 링크가 주인공」 초간단 구성 (390×844, 스크롤 0)

1. **초간단 상단바**: 앱 이름 + 보호자 설정 아이콘(👤) + 언어(`KO/EN/JA`) 순환 버튼.
2. **Hero 카드**: 실시간 GPS 상태 · 정확도 배지 · `↻` GPS 갱신 버튼 · **내 위치 링크**(지도 URL) · 좌표 · 지도명·시각 · (고도 수신 시)고도 한 줄 · **위치 힌트 칩**.
3. **🔗 내 위치 링크+멘트 보내기** (가장 큰 핵심 버튼, 텍스트 전용 공유) + 작은 **📋 링크 복사** 버튼.
4. **보조 버튼**: `📷 현장 사진 합본`(카메라) · `QR 보기`(도구·QR 탭으로 이동).
5. **원터치 긴급 전화 3개 나란히**: `119` · `112` · `보호자` (EN: `911` + `Guardian` / JA: `119` · `110` · `保護者`).
6. **하단 2탭**: `🚨 긴급 전송` / `🧰 도구·QR` — QR 코드·사진 합본·상황 멘트 10종·지도 4종·보호자·사이렌·예시/직접 입력은 모두 `도구·QR` 탭에 깔끔히 수납(기능 100% 보존).

## 기능 (전부 무료 · 결제 UI 없음)

- **앱 이름**: `위급시 내위치 링크` / `SOS My Location Link` / `緊急・現在地リンク` (title · h1 · manifest · canvasAppName · README · 허브 카드).
- **위치 힌트 — 타자 없이 두 번 터치**: 1단계 장소 칩 `🏢 건물` · `⛰️ 야외/산` · `🚗 도로` · `🌊 물가` (다시 누르면 해제). `🏢 건물` 선택 시에만 층수 칩 `지하` · `1층` · `2~5층` · `6~10층` · `11~20층` · `21층↑` · `옥상` 이 부드럽게 펼쳐짐. 선택 즉시 공유 메시지(링크+멘트)·복사·보호자 SMS에 **`[위치: 건물 · 6~10층]`** 자동 포함 (EN `[Place: Building · 6–10F]` / JA `[場所: 建物・6〜10階]`).
- **고도(altitude)**: `coords.altitude`와 `coords.altitudeAccuracy`가 실제 숫자일 때만 Hero 카드와 공유·복사 문구에 **`고도 약 54m (±8m · 참고용)`** 표시. null·미지원 기기면 줄을 숨김. **층수를 지어내거나 추정하지 않음**.
- **내 위치 링크 우선 전송 — 🔗 내 위치 링크+멘트 보내기**: 파일 없이 `navigator.share({ title, text })`만 호출 → 카카오톡·문자·메신저에서도 클릭 가능한 지도 URL + 상황 멘트 + (위치 힌트·고도) + 시각 + 좌표가 텍스트 100% 그대로 전달. 미지원 시 클립보드 자동 복사 + 토스트.
- **📋 링크 복사**: 첫 화면 작은 버튼 — 상황 멘트·위치 힌트·고도·현재 위치·시각을 클립보드로.
- **🚨 위급 상황 원터치 멘트 10종**: 2열×5행 그리드(재클릭 해제·언제든 전환·선택 시 시그널 레드 강조). 선택한 멘트가 보호자 SMS 본문 최상단 · 위치 링크 복사 · 공유 text · 합본/카드 PNG 하단 배너 4곳에 자동 반영.
- **🧰 도구·QR 탭**:
  - **대형 위치 QR · 지도 4종(KO)**: 구글맵 · 카카오맵 · 네이버지도 · 카카오내비(EN/JA는 Google Maps). QR은 100% 로컬 `vendor/qrcode.js`(MIT·UTF-8)로 생성, 위치가 바뀌면 자동 재생성.
  - **사진 · QR 카드 보내기**: `⚡ QR 카드 사진 보내기`(좌표 QR 카드 PNG 1080×1440 즉시 공유 + 공유 직전 지도 링크 자동 복사) · `📷 현장 사진 + 위치 QR 합본 만들기`(카메라 `capture="environment"`) · `🖼️ 앨범에서 고르기` · `🆘 좌표 QR 카드만`. 미리보기 모달(고정 파일명 `sos_qr_YYYYMMDD_HHMMSS.png`, PNG 매직 바이트 검증, `📤 공유하기` + 클릭 지도 링크 동시 전달 · `⬇️ 다운로드` · `📋 링크 복사`).
  - **🆘 보호자 비상 문자**: 보호자 최대 3명(`localStorage`), 누르면 `sms:번호?body=상황 멘트+위치힌트+고도+현재 위치(±m)+URL / 시각` 문자 작성창 즉시 열기. 첫 화면 `보호자` 버튼은 보호자가 있으면 첫 보호자에게 SMS, 없으면 등록 모달을 엽니다.
  - **🔔 보조 신호 도구**: 사이렌 · 호루라기(Web Audio) · 화면 점멸(흰/빨강 고휘도, 탭·ESC 종료).
  - **예시 체험 · 직접 입력**: `광주 수완지구` · `서울역` · 수동 좌표 입력(붙여넣기 허용) · `↻ GPS 다시 찾기`.
- **첫 실행 비상 연락처 안내(비차단형)**: `비상 시 누구에게 보낼까요? 먼저 등록해 두세요 (최대 3명 · 기기에만 저장)` → `저장하고 시작` / `나중에 하기 (바로 쓰기)`.
- **위치 권한 거부/꺼짐 시**: 상단 빨간 안내 카드(`위급 시 내 위치를 보내려면 위치 권한을 허용해 주세요`) + `위치 다시 요청` → 예시·직접 입력이 있는 `도구·QR` 탭으로 자동 이동.
- **KO/EN/JA 3개국어 + 국가별 긴급번호**: `?lang=ko|en|ja` → `localStorage` → `navigator.language`. KO `119 소방·구급`·`112 경찰`·`보호자`, EN `911 Emergency`·`Guardian`, JA `119 救急・消防`·`110 警察`·`保護者`.
- **PWA**: `manifest.json`, `sw.js` 오프라인 캐시(`sosqr-shell-v5`), 오리지널 아이콘.

## 구조

```
index.html · manifest.json · sw.js · .nojekyll
css/app.css           고대비 딥 다크 + 시그널 레드(#ff3b30) / 화이트 · 첫 화면 Hero + 하단 2탭
js/app.js             GPS(고도 포함) · QR 렌더 · i18n(KO/EN/JA) · 위치 힌트 칩 · 상황 10종 · 합본 캔버스 · 문자·공유 · 사이렌/점멸
vendor/qrcode.js      qrcode-generator (MIT, 로컬 번들 · UTF-8)
icons/*               앱 아이콘 (192/512/maskable/apple-touch/favicon)
tools/make_icons.py   아이콘 생성 스크립트
tools/verify.py       Playwright 라이브 검증 (390×844 · GPS 모킹 · QR 실제 디코딩 · KO/EN/JA)
```

## 검증

```
python3 tools/verify.py https://kiyoung762-design.github.io/sos-qr/ /workspace/downloads [현장사진.jpg]
```

- 라이브 **219/219 PASS** (첫 화면 스크롤 0 · 버튼 14개 이하 · 내 위치 링크 Hero · 원터치 전화 3개 · 위치 힌트 칩 KO/EN/JA · 고도 표시/null 숨김 · 도구·QR 탭 100% 기능 보존 · KO 4지도 QR 디코딩 · 링크+멘트 텍스트 전용 공유 · QR 카드 사진 공유 + 클립보드 자동 복사 · 합본/카드 1080×1440 PNG · EN 911 · JA 119·110 · EN/JA 잔존 한글 0자 · 캐시 v5 · 콘솔 오류 0 · HTTP 4xx/5xx 0 · 오프라인 PWA).
- 스크린샷: `downloads/sosqr-v5-home.png` · `sosqr-v5-tools.png` · `sosqr-v5-en.png` · `sosqr-v5-alt.png` (+ `sosqr-home.png` · `sosqr-card-preview.png` · `sosqr-situations.png` · `sosqr-guardian-tools.png` · `sosqr-card-only.png` · `sosqr-intro.png` · `sosqr-perm-card.png` · `sosqr-en.png` · `sosqr-en-card.png` · `sosqr-ja.png` · `sosqr-ja-card.png`)
