/* 위급시 내위치 링크 — 100% 브라우저 로컬 처리 (서버 전송 0 · KO/EN/JA)
   첫 화면 주인공 = 내 위치 링크 · 위치 힌트(장소→층수) · 고도 · QR·상황 10종·사진 합본·보호자·긴급전화·사이렌 */
(function () {
  'use strict';

  var MAX_GUARDIANS = 3;
  var LS_GUARDIANS = 'sosqr_guardians_v1';
  var LS_MAP = 'sosqr_map_v1';
  var LS_SETUP_DONE = 'sosqr_setup_done_v1';
  var LS_LANG = 'sosqr_lang_v1';
  var CW = 1080, CH = 1440;
  var LANGS = ['ko', 'en', 'ja'];
  var LANG_NAMES = { ko: '한국어', en: 'English', ja: '日本語' };

  /* ── 다국어 사전 (KO · EN · JA) ─────────────────────────── */
  var I18N = {
    ko: {
      docTitle: '위급시 내위치 링크 — 1초 위치 공유',
      metaDesc: '위급한 순간 내 위치 링크를 원터치로 전송. 지도 링크·상황 멘트·층수 힌트·고도를 텍스트로 즉시 공유하고, 큰 QR 코드·현장 사진 합본·119·112·보호자 비상 문자·사이렌까지. 100% 폰 안에서만 처리됩니다.',
      brandTitle: '위급시 내위치 링크',
      brandSub: '켜자마자 내 위치 링크 자동 생성 · 100% 폰 안에서 처리',
      heroAria: '내 위치 링크',
      heroLinkLabel: '내 위치 링크',
      placeLabel: '위치 힌트 (선택)',
      placeAria: '장소 선택',
      placeBuilding: '🏢 건물',
      placeOutdoor: '⛰️ 야외/산',
      placeRoad: '🚗 도로',
      placeWater: '🌊 물가',
      placeBuildingMsg: '건물',
      placeOutdoorMsg: '야외/산',
      placeRoadMsg: '도로',
      placeWaterMsg: '물가',
      floorAria: '층수 선택',
      floorBasement: '지하',
      floor1: '1층',
      floor2_5: '2~5층',
      floor6_10: '6~10층',
      floor11_20: '11~20층',
      floor21up: '21층↑',
      floorRoof: '옥상',
      placeLine: '[위치: {place}]',
      placeJoin: ' · ',
      altLine: '고도 약 {alt}m (±{acc}m · 참고용)',
      tabbarAria: '화면 전환',
      tabSend: '🚨 긴급 전송',
      tabTools: '🧰 도구·QR',
      topGuardianAria: '보호자 연락처 설정',
      callsAria: '원터치 긴급 전화',
      callGuardianLb: '보호자',
      callGuardianAria: '보호자에게 비상 문자 보내기',
      qrCardAria: '내 위치 QR 코드',
      qrCanvasAria: '내 위치 지도 링크 QR 코드',
      qrCardTitle: '📍 내 위치 QR · 지도',
      photoToolsAria: '사진·QR 카드 보내기',
      photoToolsTitle: '📷 사진 · QR 카드 보내기',
      photoQuick: '📷 현장 사진 합본',
      qrView: 'QR 보기',
      sitAria: '위급 상황 원터치 멘트',
      guardianAria: '보호자 비상 문자',
      toolsAria: '보조 신호 도구',
      fallbackAria: '위치 직접 입력 및 예시 체험',
      inLatAria: '위도', inLngAria: '경도',
      introNameAria: '보호자 이름', introPhoneAria: '보호자 전화번호',
      gNameAria: '보호자 이름', gPhoneAria: '보호자 전화번호',
      strobeStopAria: '화면 점멸 끄기',
      toastAddGuardianFirst: '보호자 연락처를 먼저 등록해 주세요',
      safetyHtml: '응급 시 <b>119·112 직접 전화</b>가 최우선입니다. 이 앱은 위치 공유 보조 도구입니다.',
      permTitle: '위급 시 내 위치를 보내려면 위치 권한을 허용해 주세요',
      permGuideHtml: "주소창 왼쪽 자물쇠(⋮) 또는 안드로이드 설정 › 앱 › 브라우저 › 권한에서 이 사이트의 <b>위치</b>를 <b>'허용'</b>으로 바꿔 주세요.",
      permBtn: '위치 다시 요청',
      statusWait: '위치 확인 중…',
      statusGps: '실시간 GPS 수신 중',
      statusExample: '예시 위치 · {name} (실제 위치 아님)',
      statusManual: '직접 입력한 위치',
      statusDenied: '위치 권한 거부됨 · 아래에서 예시/직접 입력',
      statusTimeout: '위치를 찾지 못했습니다 · 예시/직접 입력',
      statusOther: '위치를 확인할 수 없습니다 · 예시/직접 입력',
      statusNoGeo: '이 브라우저는 위치 기능을 지원하지 않습니다',
      gpsRetry: 'GPS 다시 찾기',
      qrEmptyT: '위치를 받는 중…',
      qrEmptyS: '권한을 허용하거나 아래에서 예시를 눌러 보세요',
      accPrefix: '정확도',
      urlPlaceholder: '위치를 받으면 지도 링크가 여기에 표시됩니다',
      mapGoogle: '구글맵', mapKakao: '카카오맵', mapNaver: '네이버지도', mapKakaoNavi: '카카오내비',
      mapChipsAria: '지도 앱 선택',
      sendAria: '위치 보내기',
      linkShareTitle: '내 위치 링크+멘트 보내기',
      linkShareSub: '지도 링크·상황 멘트·시각·좌표를 텍스트로 바로 전송',
      quickTitle: 'QR 카드 사진 보내기',
      quickSub: 'QR 카드 이미지 공유 + 지도 링크 자동 복사',
      photoTitle: '현장 사진 + 위치 QR 합본 만들기',
      photoSub: '사진 한 장으로 위치·시각·QR이 박힌 이미지',
      btnAlbum: '🖼️ 앨범에서 고르기',
      btnCardOnly: '🆘 좌표 QR 카드만',
      call119Num: '119', call119Lb: '📞 소방·구급', call119Href: 'tel:119', call119Aria: '119 소방 구급 전화',
      call112Num: '112', call112Lb: '🚓 경찰', call112Href: 'tel:112', call112Aria: '112 경찰 전화',
      sitTitle: '🚨 위급 상황 원터치 멘트',
      sitStateDefault: '기본', sitStateSelected: '선택됨',
      sitPreviewDefault: '기본 문구: “{ment}”',
      sitPreviewSelected: '선택한 멘트: “{ment}”',
      sitGridAria: '위급 상황 선택 (다시 누르면 해제)',
      guardianTitle: '🆘 보호자 비상 문자',
      guardianHint: '보호자 연락처를 저장하면 누르는 즉시 위치 문자가 열립니다.',
      btnAddGuardians: '＋ 보호자 연락처 추가',
      btnManageGuardians: '✏️ 보호자 연락처 관리',
      btnCopyLink: '📋 링크 복사',
      guardianGo: '문자',
      guardianAriaSend: '{name}님께 비상 위치 문자 보내기',
      toolsTitle: '🔔 보조 신호 도구',
      toolsOff: '꺼짐', toolsOn: '켜짐',
      toolSiren: '사이렌', toolWhistle: '호루라기', toolStrobe: '화면 점멸',
      toolToggle: '켜기 / 끄기', toolTapStop: '탭해 종료',
      strobeHint: '화면을 탭하면 즉시 멈춥니다',
      fallbackSummary: '위치가 안 잡히나요? — 예시 체험 · 직접 입력',
      exSuwan: '광주 수완지구', exSeoul: '서울역',
      inLatPh: '위도 35.1905', inLngPh: '경도 126.8240', btnManual: '적용',
      fallbackNoteHtml: '예시·직접 입력 위치는 실제 GPS가 아니며 화면에 <b>예시 위치</b>로 표시됩니다. 위도 칸에 <b>35.1935, 126.8240</b>처럼 한 번에 붙여 넣어도 됩니다.',
      footText: '모든 위치·사진 처리는 이 기기 브라우저 안에서만 이루어지며 서버로 전송·저장되지 않습니다.',
      introTitle: '비상 시 누구에게 보낼까요?',
      introCloseAria: '닫기 (나중에 하기)',
      introSubHtml: '먼저 등록해 두세요 <small>(최대 3명 · 기기에만 저장)</small>',
      introNamePh: '이름 (예: 아내)', introPhonePh: '전화번호 (예: 010-1234-5678)',
      btnIntroSave: '저장하고 시작', btnIntroSkip: '나중에 하기 (바로 쓰기)',
      introMeta: '등록하지 않아도 119·112 전화와 내 위치 링크는 지금 바로 쓸 수 있습니다.',
      previewTitle: '저장 준비 완료', previewCloseAria: '닫기', previewImgAlt: '현장 사진과 위치 QR 합본 미리보기',
      previewTip: '카톡·갤러리에서 QR을 길게 누르면 바로 지도가 열려요. 사진을 공유하면 지도 링크가 함께 복사돼요.',
      btnPreviewCopy: '📋 링크 복사',
      btnShare: '📤 공유하기', btnDownload: '⬇️ 다운로드', btnClose: '닫기',
      previewMetaPhoto: '1080×1440 PNG · 현장 사진 + 위치 QR 합본',
      previewMetaCard: '1080×1440 PNG · 좌표 QR 카드',
      guardianModalTitle: '보호자 연락처', guardianModalMax: '최대 3명',
      gNamePh: '이름 (예: 아내)', gPhonePh: '전화번호 (예: 010-1234-5678)',
      btnAddGuardian: '추가', btnAddGuardianFull: '최대 3명 저장됨', btnDelete: '삭제',
      guardianModalMeta: '저장한 연락처는 이 기기 브라우저(localStorage)에만 보관됩니다.',
      guardianEmpty: '저장된 보호자가 아직 없습니다.',
      langAria: '언어 변경',
      defaultMent: '긴급 도움 요청! 현재 위치입니다.',
      smsLocationPrefix: '현재 위치', smsTimeLabel: '시각',
      shareTitle: '🚨 긴급 위치 기록', shareTimeLabel: '시각', shareCoordLabel: '좌표', shareMapLabel: '지도 바로 열기',
      canvasTitle: '위급 위치 기록', canvasAppName: '위급시 내위치 링크',
      canvasTimeLabel: '촬영 시각', canvasGpsLabel: 'GPS 좌표', canvasAccLabel: '정확도',
      canvasFooterPhoto: 'QR 스캔 → 지도 열림 · 응급 시 119·112 직접 전화',
      canvasFooterCard: '응급 시 119·112 직접 전화가 최우선입니다',
      toastSituationSelected: '{label} 멘트를 선택했습니다',
      toastSituationCleared: '상황 선택 해제 · 기본 문구를 사용합니다',
      toastMapChanged: '{name} QR로 바꿨습니다',
      toastExampleApplied: '예시 위치 적용 · {name} (실제 위치 아님)',
      toastManualApplied: '직접 입력한 위치를 적용했습니다',
      toastInvalidCoord: '위도(-90~90) · 경도를 숫자로 정확히 입력해 주세요',
      toastNeedLocation: '위치를 먼저 받아 주세요 · 아래 예시 체험 가능',
      toastNeedLocationShort: '먼저 위치를 받아 주세요',
      toastCopied: '상황 문구와 위치 링크가 복사되었습니다',
      toastCopyFailed: '복사에 실패했습니다 · 링크를 길게 눌러 복사하세요',
      toastSaveFile: '저장: {filename}',
      toastShareOpened: '공유 창을 열었습니다',
      toastShareCancelErr: '공유를 열 수 없어 다운로드로 저장합니다',
      toastShareUnsupported: '공유를 지원하지 않아 다운로드로 저장합니다',
      toastQuickPreviewCopied: 'QR 카드 미리보기 · 위치 링크를 복사했습니다',
      toastQuickPreviewOnly: 'QR 카드 미리보기를 열었습니다',
      toastLinkShared: '위치 링크와 상황 멘트를 보냈습니다',
      toastLinkCopied: '위치 링크와 멘트를 복사했습니다 · 붙여넣어 보내세요',
      toastShareLinkCopied: '지도 링크가 복사됐어요! 카톡에 붙여넣기 해 주세요',
      toastImageFail: '이미지 생성에 실패했습니다 · 다시 시도해 주세요',
      toastPhotoUnreadable: '사진을 읽을 수 없습니다 · 다른 사진을 선택해 주세요',
      toastPickImage: '사진 파일을 선택해 주세요',
      toastSoundUnsupported: '이 브라우저는 소리를 지원하지 않습니다',
      toastNameEmpty: '이름을 입력해 주세요',
      toastPhoneBad: '전화번호를 확인해 주세요',
      toastGuardianMax: '보호자 연락처는 최대 3명까지 저장할 수 있습니다',
      toastGuardianSaved: '{name}님 연락처를 저장했습니다',
      toastGuardianSavedIntro: '{name}님 연락처를 저장했습니다 · 이제 바로 쓰세요',
      toastGuardianDeleted: '{name}님 연락처를 삭제했습니다',
      toastIntroSkipped: '보호자 연락처는 도구·QR 탭에서 언제든 추가할 수 있어요'
    },
    en: {
      docTitle: 'SOS My Location Link — Share in 1 second',
      metaDesc: 'Send your location link with one tap in an emergency. Share a map link, situation message, floor hint and altitude as text, plus a large QR code, scene photo card, 911 and guardian SMS, and a siren. 100% processed on your phone.',
      brandTitle: 'SOS My Location Link',
      brandSub: 'Instant location link · 100% processed on your phone',
      heroAria: 'My location link',
      heroLinkLabel: 'My location link',
      placeLabel: 'Place hint (optional)',
      placeAria: 'Choose a place',
      placeBuilding: '🏢 Building',
      placeOutdoor: '⛰️ Outdoors',
      placeRoad: '🚗 Road',
      placeWater: '🌊 Water',
      placeBuildingMsg: 'Building',
      placeOutdoorMsg: 'Outdoors',
      placeRoadMsg: 'Road',
      placeWaterMsg: 'Water',
      floorAria: 'Choose a floor',
      floorBasement: 'Basement',
      floor1: '1F',
      floor2_5: '2–5F',
      floor6_10: '6–10F',
      floor11_20: '11–20F',
      floor21up: '21F+',
      floorRoof: 'Rooftop',
      placeLine: '[Place: {place}]',
      placeJoin: ' · ',
      altLine: 'Altitude about {alt}m (±{acc}m · for reference)',
      tabbarAria: 'Switch view',
      tabSend: '🚨 Emergency send',
      tabTools: '🧰 Tools·QR',
      topGuardianAria: 'Guardian contacts',
      callsAria: 'One-tap emergency calls',
      callGuardianLb: 'Guardian',
      callGuardianAria: 'Send an emergency SMS to your guardian',
      qrCardAria: 'My location QR code',
      qrCanvasAria: 'QR code for my location map link',
      qrCardTitle: '📍 My location QR · Map',
      photoToolsAria: 'Send photo / QR card',
      photoToolsTitle: '📷 Photo · QR card send',
      photoQuick: '📷 Scene photo card',
      qrView: 'Show QR',
      sitAria: 'One-tap emergency messages',
      guardianAria: 'Emergency SMS to guardians',
      toolsAria: 'Extra signal tools',
      fallbackAria: 'Manual location and examples',
      inLatAria: 'Latitude', inLngAria: 'Longitude',
      introNameAria: 'Guardian name', introPhoneAria: 'Guardian phone',
      gNameAria: 'Guardian name', gPhoneAria: 'Guardian phone',
      strobeStopAria: 'Stop screen flash',
      toastAddGuardianFirst: 'Add a guardian contact first',
      safetyHtml: 'In an emergency, <b>call 911 directly first</b>. This app is a location-sharing helper.',
      permTitle: 'Allow location access so you can share your location in an emergency',
      permGuideHtml: 'Tap the lock (⋮) left of the address bar, or Settings › Apps › Browser › Permissions, and set <b>Location</b> for this site to <b>Allow</b>.',
      permBtn: 'Request location again',
      statusWait: 'Getting location…',
      statusGps: 'Live GPS active',
      statusExample: 'Example · {name} (not your real location)',
      statusManual: 'Entered location',
      statusDenied: 'Location denied · use an example or enter manually below',
      statusTimeout: 'Location not found · use an example or enter manually',
      statusOther: "Can't get location · use an example or enter manually",
      statusNoGeo: "This browser doesn't support location",
      gpsRetry: 'Find GPS again',
      qrEmptyT: 'Getting location…',
      qrEmptyS: 'Allow permission or tap an example below',
      accPrefix: 'Accuracy',
      urlPlaceholder: 'The map link appears here once location is ready',
      mapGoogle: 'Google Maps', mapKakao: 'Kakao Map', mapNaver: 'Naver Map', mapKakaoNavi: 'Kakao Navi',
      mapChipsAria: 'Choose map app',
      sendAria: 'Send location',
      linkShareTitle: 'Send my location link + message',
      linkShareSub: 'Map link, message, time and coordinates sent as text',
      quickTitle: 'Send QR card photo',
      quickSub: 'Share the QR card image + map link auto-copied',
      photoTitle: 'Make scene photo + location QR card',
      photoSub: 'One photo with location, time and QR stamped on',
      btnAlbum: '🖼️ Pick from album',
      btnCardOnly: '🆘 QR card only',
      call119Num: '911', call119Lb: '🚨 Emergency', call119Href: 'tel:911', call119Aria: 'Call 911 emergency',
      call112Num: '112', call112Lb: '🚓 Police', call112Href: 'tel:112', call112Aria: 'Call police',
      sitTitle: '🚨 One-tap emergency messages',
      sitStateDefault: 'Default', sitStateSelected: 'Selected',
      sitPreviewDefault: 'Default message: “{ment}”',
      sitPreviewSelected: 'Selected message: “{ment}”',
      sitGridAria: 'Choose an emergency situation (tap again to clear)',
      guardianTitle: '🆘 Emergency SMS to guardians',
      guardianHint: "Save a guardian's number and one tap opens a location text message.",
      btnAddGuardians: '＋ Add guardian contact',
      btnManageGuardians: '✏️ Manage guardian contacts',
      btnCopyLink: '📋 Copy link',
      guardianGo: 'SMS',
      guardianAriaSend: 'Send emergency location SMS to {name}',
      toolsTitle: '🔔 Extra signal tools',
      toolsOff: 'Off', toolsOn: 'On',
      toolSiren: 'Siren', toolWhistle: 'Whistle', toolStrobe: 'Screen flash',
      toolToggle: 'On / Off', toolTapStop: 'Tap to stop',
      strobeHint: 'Tap anywhere to stop',
      fallbackSummary: 'No location? — Try examples · Enter manually',
      exSuwan: 'Gwangju Suwan', exSeoul: 'Seoul Station',
      inLatPh: 'Lat 35.1905', inLngPh: 'Lng 126.8240', btnManual: 'Apply',
      fallbackNoteHtml: 'Example and manual locations are not real GPS and are marked as <b>example</b> on screen. You can also paste <b>35.1935, 126.8240</b> into the latitude field.',
      footText: 'All location and photo processing happens only in this browser on your device. Nothing is sent to or stored on a server.',
      introTitle: 'Who should we contact in an emergency?',
      introCloseAria: 'Close (later)',
      introSubHtml: 'Save them now <small>(up to 3 · stored only on this device)</small>',
      introNamePh: 'Name (e.g. Mom)', introPhonePh: 'Phone (e.g. 010-1234-5678)',
      btnIntroSave: 'Save and start', btnIntroSkip: 'Later (use right now)',
      introMeta: 'You can still call 911 and use your location link right now without saving.',
      previewTitle: 'Ready to save', previewCloseAria: 'Close', previewImgAlt: 'Preview of the scene photo and location QR card',
      previewTip: 'In KakaoTalk or your gallery, long-press the QR to open the map. Sharing the photo also copies the map link.',
      btnPreviewCopy: '📋 Copy link',
      btnShare: '📤 Share', btnDownload: '⬇️ Download', btnClose: 'Close',
      previewMetaPhoto: '1080×1440 PNG · Scene photo + location QR',
      previewMetaCard: '1080×1440 PNG · Location QR card',
      guardianModalTitle: 'Guardian contacts', guardianModalMax: 'up to 3',
      gNamePh: 'Name (e.g. Mom)', gPhonePh: 'Phone (e.g. 010-1234-5678)',
      btnAddGuardian: 'Add', btnAddGuardianFull: '3 saved (max)', btnDelete: 'Delete',
      guardianModalMeta: 'Saved contacts stay only in this browser (localStorage).',
      guardianEmpty: 'No guardians saved yet.',
      langAria: 'Change language',
      defaultMent: 'Emergency! Here is my location.',
      smsLocationPrefix: 'Location', smsTimeLabel: 'Time',
      shareTitle: '🚨 Emergency location record', shareTimeLabel: 'Time', shareCoordLabel: 'Coordinates', shareMapLabel: 'Open map',
      canvasTitle: 'Emergency Location', canvasAppName: 'SOS My Location Link',
      canvasTimeLabel: 'Time taken', canvasGpsLabel: 'GPS coordinates', canvasAccLabel: 'Accuracy',
      canvasFooterPhoto: 'Scan QR → open map · In an emergency call 911 first',
      canvasFooterCard: 'In an emergency, call 911 first',
      toastSituationSelected: '{label} message selected',
      toastSituationCleared: 'Situation cleared · using the default message',
      toastMapChanged: 'Switched QR to {name}',
      toastExampleApplied: 'Example applied · {name} (not a real location)',
      toastManualApplied: 'Applied the entered location',
      toastInvalidCoord: 'Enter a valid latitude (-90~90) and longitude (-180~180)',
      toastNeedLocation: 'Get a location first · or try an example below',
      toastNeedLocationShort: 'Get a location first',
      toastCopied: 'Message and location link copied',
      toastCopyFailed: 'Copy failed · long-press the link to copy',
      toastSaveFile: 'Saved: {filename}',
      toastShareOpened: 'Share sheet opened',
      toastShareCancelErr: 'Could not open share · saving as download',
      toastShareUnsupported: 'Sharing not supported · saving as download',
      toastQuickPreviewCopied: 'QR card ready · location link copied',
      toastQuickPreviewOnly: 'Opened QR card preview',
      toastLinkShared: 'Location link and message sent',
      toastLinkCopied: 'Location link and message copied · paste to send',
      toastShareLinkCopied: 'Map link copied! Paste it into KakaoTalk or any chat',
      toastImageFail: 'Image generation failed · please try again',
      toastPhotoUnreadable: "Can't read this photo · choose another",
      toastPickImage: 'Please choose a photo file',
      toastSoundUnsupported: "This browser doesn't support sound",
      toastNameEmpty: 'Please enter a name',
      toastPhoneBad: 'Please check the phone number',
      toastGuardianMax: 'You can save up to 3 guardians',
      toastGuardianSaved: 'Saved {name}',
      toastGuardianSavedIntro: 'Saved {name} · you are ready to go',
      toastGuardianDeleted: 'Deleted {name}',
      toastIntroSkipped: 'You can add guardian contacts anytime in the Tools·QR tab'
    },
    ja: {
      docTitle: '緊急・現在地リンク — 1秒で位置共有',
      metaDesc: '緊急時に現在地リンクをワンタップ送信。地図リンク・メッセージ・階数ヒント・高度をテキストで共有し、大きなQRコード・現場写真カード・119/110通報・保護者SMS・サイレンも。処理はすべてスマホ内で完結します。',
      brandTitle: '緊急・現在地リンク',
      brandSub: '起動すぐ現在地リンク自動生成・100%スマホ内で処理',
      heroAria: '現在地リンク',
      heroLinkLabel: '現在地リンク',
      placeLabel: '場所ヒント（任意）',
      placeAria: '場所を選択',
      placeBuilding: '🏢 建物',
      placeOutdoor: '⛰️ 屋外・山',
      placeRoad: '🚗 道路',
      placeWater: '🌊 水辺',
      placeBuildingMsg: '建物',
      placeOutdoorMsg: '屋外・山',
      placeRoadMsg: '道路',
      placeWaterMsg: '水辺',
      floorAria: '階数を選択',
      floorBasement: '地下',
      floor1: '1階',
      floor2_5: '2〜5階',
      floor6_10: '6〜10階',
      floor11_20: '11〜20階',
      floor21up: '21階〜',
      floorRoof: '屋上',
      placeLine: '[場所: {place}]',
      placeJoin: '・',
      altLine: '高度 約{alt}m（±{acc}m・参考値）',
      tabbarAria: '画面切替',
      tabSend: '🚨 緊急送信',
      tabTools: '🧰 ツール・QR',
      topGuardianAria: '保護者の連絡先設定',
      callsAria: 'ワンタップ緊急通報',
      callGuardianLb: '保護者',
      callGuardianAria: '保護者へ緊急SMSを送る',
      qrCardAria: '現在地QRコード',
      qrCanvasAria: '現在地の地図リンクQRコード',
      qrCardTitle: '📍 現在地QR・地図',
      photoToolsAria: '写真・QRカード送信',
      photoToolsTitle: '📷 写真・QRカード送信',
      photoQuick: '📷 現場写真＋合成',
      qrView: 'QRを見る',
      sitAria: '緊急状況ワンタップメッセージ',
      guardianAria: '保護者への緊急SMS',
      toolsAria: '補助シグナルツール',
      fallbackAria: '位置の手入力・例示',
      inLatAria: '緯度', inLngAria: '経度',
      introNameAria: '保護者の名前', introPhoneAria: '保護者の電話番号',
      gNameAria: '保護者の名前', gPhoneAria: '保護者の電話番号',
      strobeStopAria: '画面点滅を停止',
      toastAddGuardianFirst: '先に保護者の連絡先を登録してください',
      safetyHtml: '緊急時は<b>119・110への直接通報</b>が最優先です。このアプリは位置共有の補助ツールです。',
      permTitle: '緊急時に現在地を送るには位置情報の許可が必要です',
      permGuideHtml: 'アドレスバー左の鍵(⋮)、または設定 › アプリ › ブラウザ › 権限で、このサイトの<b>位置情報</b>を<b>「許可」</b>に変更してください。',
      permBtn: '位置を再リクエスト',
      statusWait: '位置を取得中…',
      statusGps: 'GPSリアルタイム受信中',
      statusExample: '例示位置・{name}（実際の位置ではありません）',
      statusManual: '手入力した位置',
      statusDenied: '位置情報が拒否されました・下で例示/手入力',
      statusTimeout: '位置を取得できません・例示/手入力',
      statusOther: '位置を確認できません・例示/手入力',
      statusNoGeo: 'このブラウザは位置情報に対応していません',
      gpsRetry: 'GPSを再取得',
      qrEmptyT: '位置を取得中…',
      qrEmptyS: '許可するか、下の例示をタップしてください',
      accPrefix: '精度',
      urlPlaceholder: '位置を取得すると地図リンクがここに表示されます',
      mapGoogle: 'Googleマップ', mapKakao: 'Kakaoマップ', mapNaver: 'Naverマップ', mapKakaoNavi: 'Kakaoナビ',
      mapChipsAria: '地図アプリを選択',
      sendAria: '位置を送る',
      linkShareTitle: '現在地リンク＋メッセージを送る',
      linkShareSub: '地図リンク・メッセージ・時刻・座標をテキストで送信',
      quickTitle: 'QRカード写真を送る',
      quickSub: 'QRカード画像を共有＋地図リンクを自動コピー',
      photoTitle: '現場写真＋位置QRの合成画像を作る',
      photoSub: '写真1枚で位置・時刻・QR入りの画像',
      btnAlbum: '🖼️ アルバムから選ぶ',
      btnCardOnly: '🆘 座標QRカードのみ',
      call119Num: '119', call119Lb: '🚑 救急・消防', call119Href: 'tel:119', call119Aria: '119 救急・消防に電話',
      call112Num: '110', call112Lb: '🚓 警察', call112Href: 'tel:110', call112Aria: '110 警察に電話',
      sitTitle: '🚨 緊急状況ワンタップメッセージ',
      sitStateDefault: '基本', sitStateSelected: '選択中',
      sitPreviewDefault: '基本文： “{ment}”',
      sitPreviewSelected: '選択したメッセージ： “{ment}”',
      sitGridAria: '緊急状況を選択（もう一度押すと解除）',
      guardianTitle: '🆘 保護者への緊急SMS',
      guardianHint: '保護者の連絡先を保存すると、タップですぐに位置メッセージが開きます。',
      btnAddGuardians: '＋ 保護者を追加',
      btnManageGuardians: '✏️ 保護者を管理',
      btnCopyLink: '📋 リンクをコピー',
      guardianGo: 'SMS',
      guardianAriaSend: '{name}へ緊急位置SMSを送る',
      toolsTitle: '🔔 補助シグナルツール',
      toolsOff: 'オフ', toolsOn: 'オン',
      toolSiren: 'サイレン', toolWhistle: 'ホイッスル', toolStrobe: '画面点滅',
      toolToggle: 'オン / オフ', toolTapStop: 'タップで停止',
      strobeHint: '画面をタップするとすぐ停止します',
      fallbackSummary: '位置が取れない？ — 例示・手入力',
      exSuwan: '光州スワン地区', exSeoul: 'ソウル駅',
      inLatPh: '緯度 35.1905', inLngPh: '経度 126.8240', btnManual: '適用',
      fallbackNoteHtml: '例示・手入力の位置は実際のGPSではなく、画面に<b>例示位置</b>と表示されます。緯度欄に<b>35.1935, 126.8240</b>のようにまとめて貼り付けも可能です。',
      footText: '位置・写真の処理はすべてこの端末のブラウザ内で行われ、サーバーへの送信・保存はありません。',
      introTitle: '緊急時、誰に送りますか？',
      introCloseAria: '閉じる（あとで）',
      introSubHtml: '先に登録しておきましょう <small>（最大3名・端末内のみに保存）</small>',
      introNamePh: '名前（例：家族）', introPhonePh: '電話番号（例：090-1234-5678）',
      btnIntroSave: '保存して開始', btnIntroSkip: 'あとで（今すぐ使う）',
      introMeta: '登録しなくても119・110への通報と現在地リンクは今すぐ使えます。',
      previewTitle: '保存の準備完了', previewCloseAria: '閉じる', previewImgAlt: '現場写真と位置QRの合成プレビュー',
      previewTip: 'KakaoTalkやギャラリーでQRを長押しすると地図が開きます。写真を共有すると地図リンクもコピーされます。',
      btnPreviewCopy: '📋 リンクをコピー',
      btnShare: '📤 共有', btnDownload: '⬇️ ダウンロード', btnClose: '閉じる',
      previewMetaPhoto: '1080×1440 PNG・現場写真＋位置QR合成',
      previewMetaCard: '1080×1440 PNG・座標QRカード',
      guardianModalTitle: '保護者の連絡先', guardianModalMax: '最大3名',
      gNamePh: '名前（例：家族）', gPhonePh: '電話番号（例：090-1234-5678）',
      btnAddGuardian: '追加', btnAddGuardianFull: '最大3名保存済み', btnDelete: '削除',
      guardianModalMeta: '保存した連絡先はこの端末のブラウザ（localStorage）内のみに保管されます。',
      guardianEmpty: '保存された保護者はまだいません。',
      langAria: '言語を変更',
      defaultMent: '緊急です！現在地はこちらです。',
      smsLocationPrefix: '現在地', smsTimeLabel: '時刻',
      shareTitle: '🚨 緊急位置記録', shareTimeLabel: '時刻', shareCoordLabel: '座標', shareMapLabel: '地図を開く',
      canvasTitle: '緊急位置記録', canvasAppName: '緊急・現在地リンク',
      canvasTimeLabel: '撮影時刻', canvasGpsLabel: 'GPS座標', canvasAccLabel: '精度',
      canvasFooterPhoto: 'QRスキャン→地図が開く・緊急時は119・110へ直接通報',
      canvasFooterCard: '緊急時は119・110への直接通報が最優先です',
      toastSituationSelected: '{label}のメッセージを選択しました',
      toastSituationCleared: '状況選択を解除・基本文を使用します',
      toastMapChanged: 'QRを{name}に切り替えました',
      toastExampleApplied: '例示位置を適用・{name}（実際の位置ではありません）',
      toastManualApplied: '手入力した位置を適用しました',
      toastInvalidCoord: '緯度（-90~90）・経度（-180~180）を数字で入力してください',
      toastNeedLocation: '先に位置を取得してください・下の例示も使えます',
      toastNeedLocationShort: '先に位置を取得してください',
      toastCopied: 'メッセージと位置リンクをコピーしました',
      toastCopyFailed: 'コピーに失敗しました・リンクを長押ししてコピーしてください',
      toastSaveFile: '保存: {filename}',
      toastShareOpened: '共有画面を開きました',
      toastShareCancelErr: '共有を開けないためダウンロードします',
      toastShareUnsupported: '共有に非対応のためダウンロードします',
      toastQuickPreviewCopied: 'QRカード準備完了・位置リンクをコピーしました',
      toastQuickPreviewOnly: 'QRカードのプレビューを開きました',
      toastLinkShared: '位置リンクとメッセージを送りました',
      toastLinkCopied: '位置リンクとメッセージをコピーしました・貼り付けて送信',
      toastShareLinkCopied: '地図リンクをコピーしました！KakaoTalkに貼り付けて送ってください',
      toastImageFail: '画像の作成に失敗しました・もう一度お試しください',
      toastPhotoUnreadable: '写真を読み込めません・別の写真を選んでください',
      toastPickImage: '写真ファイルを選択してください',
      toastSoundUnsupported: 'このブラウザは音声に対応していません',
      toastNameEmpty: '名前を入力してください',
      toastPhoneBad: '電話番号を確認してください',
      toastGuardianMax: '保護者は最大3名まで保存できます',
      toastGuardianSaved: '{name}を保存しました',
      toastGuardianSavedIntro: '{name}を保存しました・すぐ使えます',
      toastGuardianDeleted: '{name}を削除しました',
      toastIntroSkipped: '保護者はツール・QRタブからいつでも追加できます'
    }
  };

  /* ── 위급 상황 10종 (KO · EN · JA) ──────────────────────── */
  var SITUATIONS_I18N = {
    ko: [
      { emoji: '🩹', label: '다쳤어요·응급', msg: '심하게 다쳤습니다! 움직이기 어렵습니다. 빠른 구조 부탁드립니다.' },
      { emoji: '🚗', label: '교통사고', msg: '교통사고가 발생했습니다. 현재 위치로 확인·지원 부탁드립니다.' },
      { emoji: '⛰️', label: '등산 조난·길 잃음', msg: '산에서 길을 잃어 움직이기 어렵습니다. 현재 위치로 구조 요청합니다.' },
      { emoji: '🔥', label: '화재·연기 발견', msg: '화재(연기)를 발견했습니다. 현재 위치 확인 및 119 신고 부탁드립니다.' },
      { emoji: '🆘', label: '위협·따라옴', msg: '위협을 느끼고 있습니다. 지금 바로 연락·확인 부탁드립니다.' },
      { emoji: '🛗', label: '엘리베이터·갇힘', msg: '실내/엘리베이터에 갇혔습니다. 현재 위치 확인·구조 요청합니다.' },
      { emoji: '🌊', label: '침수·낙석 위험', msg: '주변이 침수/낙석 등 위험 상황입니다. 현재 위치 확인 부탁드립니다.' },
      { emoji: '😵', label: '어지러움·응급증상', msg: '몸이 갑자기 안 좋아 움직이기 어렵습니다. 바로 연락·확인 부탁드립니다.' },
      { emoji: '🧒', label: '아이·가족 떨어짐', msg: '긴급! 아이/가족과 떨어져 도움이 필요합니다. 현재 위치 확인 부탁드립니다.' },
      { emoji: '🚙', label: '차량 고장·정차', msg: '차량이 고장 나 도로에 멈췄습니다. 현재 위치 확인 부탁드립니다.' }
    ],
    en: [
      { emoji: '🩹', label: 'Injured · Emergency', msg: "I'm badly injured! I can barely move. Please send help quickly." },
      { emoji: '🚗', label: 'Traffic accident', msg: 'A traffic accident happened. Please check and send help to my location.' },
      { emoji: '⛰️', label: 'Lost · Mountain rescue', msg: "I'm lost in the mountains and can hardly move. Please send rescue to my location." },
      { emoji: '🔥', label: 'Fire · Smoke', msg: 'I found a fire (smoke). Please check my location and call 911.' },
      { emoji: '🆘', label: 'Threatened · Followed', msg: 'I feel threatened. Please contact and check on me right away.' },
      { emoji: '🛗', label: 'Stuck · Elevator', msg: "I'm trapped inside / in an elevator. Please check my location and send help." },
      { emoji: '🌊', label: 'Flood · Rockfall risk', msg: 'My surroundings are dangerous (flooding / falling rocks). Please check my location.' },
      { emoji: '😵', label: 'Dizzy · Medical emergency', msg: 'I suddenly feel very unwell and can hardly move. Please contact and check on me right away.' },
      { emoji: '🧒', label: 'Child · Family missing', msg: "URGENT! I'm separated from my child/family and need help. Please check my location." },
      { emoji: '🚙', label: 'Car trouble · Stopped', msg: 'My car broke down and stopped on the road. Please check my location.' }
    ],
    ja: [
      { emoji: '🩹', label: 'けが・救急', msg: '大けがをしました！ほとんど動けません。早く救助してください。' },
      { emoji: '🚗', label: '交通事故', msg: '交通事故が発生しました。現在地の確認・支援をお願いします。' },
      { emoji: '⛰️', label: '山で道に迷った', msg: '山で道に迷い、動くのが難しいです。現在地へ救助を要請します。' },
      { emoji: '🔥', label: '火災・煙を発見', msg: '火災（煙）を発見しました。現在地を確認し、119番通報をお願いします。' },
      { emoji: '🆘', label: '脅威・つきまとい', msg: '脅威を感じています。すぐに連絡・確認をお願いします。' },
      { emoji: '🛗', label: 'エレベーター・閉じ込め', msg: '室内／エレベーターに閉じ込められました。現在地の確認・救助を要請します。' },
      { emoji: '🌊', label: '浸水・落石の危険', msg: '周囲が浸水・落石などの危険な状況です。現在地を確認してください。' },
      { emoji: '😵', label: 'めまい・急病', msg: '急に体調が悪くなり、動くのが難しいです。すぐに連絡・確認をお願いします。' },
      { emoji: '🧒', label: '子ども・家族とはぐれた', msg: '緊急！子ども／家族とはぐれ、助けが必要です。現在地を確認してください。' },
      { emoji: '🚙', label: '車の故障・停車', msg: '車が故障し、道路で停まりました。現在地を確認してください。' }
    ]
  };

  var MAPS = {
    google: { build: function (la, ln) { return 'https://maps.google.com/?q=' + la + ',' + ln; } },
    kakao: { build: function (la, ln) { return 'https://map.kakao.com/link/map/긴급위치,' + la + ',' + ln; } },
    naver: { build: function (la, ln) { return 'https://map.naver.com/p/search/' + la + ',' + ln; } },
    kakaoNavi: { build: function (la, ln) { return 'https://map.kakao.com/link/to/긴급위치,' + la + ',' + ln; } }
  };
  var FONT_KR = '"Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Nanum Gothic", sans-serif';
  var FONT_MONO = '"DejaVu Sans Mono", "Roboto Mono", ui-monospace, Menlo, Consolas, monospace';

  var lang = 'ko';

  function $(id) { return document.getElementById(id); }
  function t(key) {
    var d = I18N[lang] || I18N.ko;
    return (d[key] !== undefined) ? d[key] : I18N.ko[key];
  }
  function fmt(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return (vars && vars[k] !== undefined) ? String(vars[k]) : m;
    });
  }
  function situations() { return SITUATIONS_I18N[lang] || SITUATIONS_I18N.ko; }
  function mapName(key) { return t('map' + key.charAt(0).toUpperCase() + key.slice(1)); }
  function placeKeys() { return ['building', 'outdoor', 'road', 'water']; }
  function floorKeys() { return ['floorBasement', 'floor1', 'floor2_5', 'floor6_10', 'floor11_20', 'floor21up', 'floorRoof']; }
  function placeLabel(key) { return t('place' + key.charAt(0).toUpperCase() + key.slice(1) + 'Msg'); }
  function floorLabel(idx) { return t(floorKeys()[idx]); }

  var state = {
    lat: null, lng: null, acc: null,
    alt: null, altAcc: null,
    place: null, floor: null, tab: 'send',
    source: 'none', sourceName: '',
    koMap: 'google', map: 'google',
    watchId: null,
    gpsErr: false, permBlocked: false,
    statusKind: 'wait',
    situation: null,
    url: '', qrKey: '', modules: 0
  };

  var guardians = [];
  var soundMode = null;      // null | 'siren' | 'whistle'
  var strobeOn = false;
  var audioCtx = null;
  var soundNodes = null;
  var lastComposite = null;
  var toastTimer = 0;

  /* ── 날짜·숫자 ──────────────────────────────────────────── */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDateTime(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' +
      pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  function fmtCompact(d) {
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' +
      pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }
  function fmtAcc(a) {
    return (a === null || a === undefined || !isFinite(a)) ? '±--m' : '±' + Math.round(a) + 'm';
  }
  function coordStr(lat, lng) { return lat.toFixed(6) + ', ' + lng.toFixed(6); }

  /* ── 지도 URL · 문자·공유 본문 ───────────────────────────── */
  function buildMapUrl(lat, lng, mapKey) {
    var m = MAPS[mapKey] || MAPS.google;
    return m.build(lat.toFixed(6), lng.toFixed(6));
  }
  function currentUrl() {
    if (state.lat === null) return '';
    return buildMapUrl(state.lat, state.lng, state.map);
  }
  function situationObj() {
    if (state.situation === null || state.situation === undefined) return null;
    return situations()[state.situation] || null;
  }
  // 위치 힌트(장소·층수) + 고도 한 줄 — 타자 없이 두 번 터치
  function placePhrase() {
    if (!state.place) return '';
    var p = placeLabel(state.place);
    if (state.place === 'building' && state.floor !== null) p += t('placeJoin') + floorLabel(state.floor);
    return fmt(t('placeLine'), { place: p });
  }
  function altLine() {
    if (state.alt === null || state.altAcc === null) return '';
    return fmt(t('altLine'), { alt: Math.round(state.alt), acc: Math.round(state.altAcc) });
  }
  function extraLines() {
    var out = [];
    var pl = placePhrase(); if (pl) out.push(pl);
    var al = altLine(); if (al) out.push(al);
    return out;
  }
  // 보호자 SMS · 위치 링크 복사 공용 본문 — 상황 멘트(또는 기본 문구) 최상단 + [위치 힌트]·고도(있을 때만) + 현재 위치·시각
  function buildSmsBody(lat, lng, acc, mapKey, time, sit) {
    var s = (sit === undefined) ? situationObj() : sit;
    var top = s ? s.msg : t('defaultMent');
    var ex = extraLines();
    return top + '\n' + (ex.length ? ex.join('\n') + '\n' : '') + t('smsLocationPrefix') + '(' + fmtAcc(acc) + '): ' +
      buildMapUrl(lat, lng, mapKey) + ' / ' + t('smsTimeLabel') + ': ' + time;
  }
  function buildCopyText() {
    if (state.lat === null) return '';
    return buildSmsBody(state.lat, state.lng, state.acc, state.map, fmtDateTime(new Date()));
  }
  // 공유(navigator.share)용 문구 — PNG와 함께 상황 멘트·클릭 가능한 지도 링크·좌표·시각을 보낸다
  function buildShareText() {
    if (state.lat === null) return '';
    var s = situationObj();
    var ment = s ? (s.emoji + ' ' + s.label + ' — ' + s.msg) : t('defaultMent');
    var ex = extraLines();
    return t('shareTitle') + '\n' +
      ment + '\n' +
      (ex.length ? ex.join('\n') + '\n' : '') +
      t('shareTimeLabel') + ': ' + fmtDateTime(new Date()) + '\n' +
      t('shareCoordLabel') + ': ' + coordStr(state.lat, state.lng) + ' (' + fmtAcc(state.acc) + ')\n' +
      t('shareMapLabel') + ': ' + currentUrl();
  }

  /* ── 위급 상황 원터치 멘트 10종 ─────────────────────────── */
  function setSituation(idx) {
    if (idx === null || idx === undefined || isNaN(idx)) state.situation = null;
    else state.situation = (idx >= 0 && idx < 10) ? idx : null;
    renderSituationUi();
    updateGuardianLinks();
  }
  function renderSituationUi() {
    var btns = document.querySelectorAll('.sit-btn');
    var sits = situations();
    for (var i = 0; i < btns.length; i++) {
      var idx = +btns[i].getAttribute('data-sit');
      var so = sits[idx];
      if (so) {
        var em = btns[i].querySelector('.sit-emoji');
        var lb = btns[i].querySelector('.sit-label');
        if (em) em.textContent = so.emoji;
        if (lb) lb.textContent = so.label;
      }
      var on = state.situation === idx;
      btns[i].classList.toggle('is-on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var s = situationObj();
    var pv = $('sitPreview'), st = $('sitState');
    if (!pv || !st) return;
    if (s) {
      pv.classList.add('is-on');
      pv.textContent = fmt(t('sitPreviewSelected'), { ment: s.msg });
      st.textContent = t('sitStateSelected');
      st.classList.add('on');
    } else {
      pv.classList.remove('is-on');
      pv.textContent = fmt(t('sitPreviewDefault'), { ment: t('defaultMent') });
      st.textContent = t('sitStateDefault');
      st.classList.remove('on');
    }
  }

  /* ── 위치 힌트 칩 (장소 → 층수) · 탭 ──────────────────────── */
  function renderPlaceUi() {
    var pc = document.querySelectorAll('.pchip');
    for (var i = 0; i < pc.length; i++) {
      var on = pc[i].getAttribute('data-place') === state.place;
      pc[i].classList.toggle('is-on', on);
      pc[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var isBuilding = state.place === 'building';
    if (!isBuilding) state.floor = null;
    var fc = $('floorChips');
    if (fc) fc.hidden = !isBuilding;
    var fb = document.querySelectorAll('.fchip');
    for (var j = 0; j < fb.length; j++) {
      var idx = +fb[j].getAttribute('data-floor');
      var onF = isBuilding && state.floor === idx;
      fb[j].classList.toggle('is-on', onF);
      fb[j].setAttribute('aria-pressed', onF ? 'true' : 'false');
    }
  }
  function setPlace(key) {
    if (placeKeys().indexOf(key) < 0) key = null;
    if (state.place === key) { state.place = null; state.floor = null; }
    else { state.place = key; if (key !== 'building') state.floor = null; }
    renderPlaceUi();
    updateGuardianLinks();
  }
  function setFloor(idx) {
    if (state.place !== 'building') return;
    if (!(idx >= 0 && idx < floorKeys().length)) idx = null;
    state.floor = (state.floor === idx) ? null : idx;
    renderPlaceUi();
    updateGuardianLinks();
  }
  function setTab(name) {
    if (name !== 'tools') name = 'send';
    state.tab = name;
    var isSend = name === 'send';
    $('panelSend').hidden = !isSend;
    $('panelTools').hidden = isSend;
    $('tabSend').classList.toggle('is-on', isSend);
    $('tabTools').classList.toggle('is-on', !isSend);
    $('tabSend').setAttribute('aria-selected', isSend ? 'true' : 'false');
    $('tabTools').setAttribute('aria-selected', isSend ? 'false' : 'true');
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ── 토스트 ─────────────────────────────────────────────── */
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }

  /* ── QR (100% 로컬 · UTF-8 한글 지원) ───────────────────── */
  function useUtf8Qr() {
    if (window.qrcode && qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) {
      qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    }
  }
  function makeQr(text) {
    useUtf8Qr();
    var qr = qrcode(0, 'M');
    qr.addData(text, 'Byte');
    qr.make();
    return qr;
  }
  function drawQrBox(ctx, qr, x, y, w, h) {
    // 흰 바탕 위에 QR 모듈(검정) — 조용한 여백 4모듈 포함
    var n = qr.getModuleCount();
    var margin = 4, total = n + margin * 2;
    var cell = Math.floor(Math.min(w, h) / total);
    if (cell < 1) cell = 1;
    var size = cell * total;
    var ox = x + Math.floor((w - size) / 2);
    var oy = y + Math.floor((h - size) / 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox, oy, size, size);
    ctx.fillStyle = '#000000';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(ox + (margin + c) * cell, oy + (margin + r) * cell, cell, cell);
      }
    }
    return { x: ox, y: oy, size: size, cell: cell, modules: n };
  }

  function renderQr() {
    var cv = $('qrCanvas'), box = $('qrBox');
    if (state.lat === null) {
      box.classList.remove('has-qr');
      state.url = ''; state.qrKey = '';
      $('urlText').textContent = t('urlPlaceholder');
      $('urlText').removeAttribute('data-url');
      document.documentElement.removeAttribute('data-qr-url');
      return;
    }
    var url = buildMapUrl(state.lat, state.lng, state.map);
    state.url = url;
    $('urlText').textContent = url;
    $('urlText').setAttribute('data-url', url);
    document.documentElement.setAttribute('data-qr-url', url);
    if (state.qrKey === url) return; // 같은 내용이면 다시 그리지 않음

    var qr = makeQr(url);
    var n = qr.getModuleCount();
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    var margin = 4, total = n + margin * 2;
    var cell = Math.floor(cv.width / total);
    var size = cell * total;
    var off = Math.floor((cv.width - size) / 2);
    ctx.fillStyle = '#000000';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(off + (margin + c) * cell, off + (margin + r) * cell, cell, cell);
      }
    }
    state.qrKey = url;
    state.modules = n;
    box.classList.add('has-qr');
  }

  /* ── 상태 표시 ──────────────────────────────────────────── */
  function updateStatusUi() {
    var cls, text;
    if (state.source === 'gps') { cls = 'gps'; text = t('statusGps'); }
    else if (state.source === 'example') { cls = 'example'; text = fmt(t('statusExample'), { name: state.sourceName || '' }); }
    else if (state.source === 'manual') { cls = 'manual'; text = t('statusManual'); }
    else if (state.statusKind === 'errDenied') { cls = 'err'; text = t('statusDenied'); }
    else if (state.statusKind === 'errTimeout') { cls = 'err'; text = t('statusTimeout'); }
    else if (state.statusKind === 'errOther') { cls = 'err'; text = t('statusOther'); }
    else if (state.statusKind === 'noGeo') { cls = 'err'; text = t('statusNoGeo'); }
    else { cls = 'wait'; text = t('statusWait'); }
    $('statusPill').className = 'status-pill ' + cls;
    $('statusText').textContent = text;
  }
  function updatePermCard() {
    var pc = $('permCard');
    if (!pc) return;
    var show = !!state.permBlocked && state.source !== 'example' && state.source !== 'manual';
    pc.hidden = !show;
  }
  function isErrKind() {
    return state.statusKind === 'errDenied' || state.statusKind === 'errTimeout' ||
      state.statusKind === 'errOther' || state.statusKind === 'noGeo';
  }
  function updateLocationUi() {
    var has = state.lat !== null;
    $('coordText').textContent = has ? coordStr(state.lat, state.lng) : '--.------, ---.------';
    $('coordText').setAttribute('data-lat', has ? state.lat.toFixed(6) : '');
    $('coordText').setAttribute('data-lng', has ? state.lng.toFixed(6) : '');
    $('accText').textContent = t('accPrefix') + ' ' + fmtAcc(state.acc);
    $('mapNameText').textContent = mapName(state.map);
    var qmb = $('qrMapBadge'); if (qmb) qmb.textContent = mapName(state.map);
    var al = altLine(), ar = $('altRow'), at = $('altText');
    if (ar && at) { ar.hidden = !al; at.textContent = al; }
    updateStatusUi();
    updatePermCard();
    updateGuardianLinks();
  }
  function setLocation(lat, lng, acc, source, sourceName, alt, altAcc) {
    state.lat = +lat; state.lng = +lng;
    state.acc = (acc === null || acc === undefined || !isFinite(acc)) ? null : +acc;
    state.alt = (typeof alt === 'number' && isFinite(alt)) ? alt : null;
    state.altAcc = (typeof altAcc === 'number' && isFinite(altAcc)) ? altAcc : null;
    state.source = source;
    state.sourceName = sourceName || '';
    updateLocationUi();
    renderQr();
    updateGuardianLinks();
  }

  /* ── GPS ────────────────────────────────────────────────── */
  function stopWatch() {
    if (state.watchId !== null) {
      try { navigator.geolocation.clearWatch(state.watchId); } catch (e) {}
      state.watchId = null;
    }
  }
  function startGps() {
    if (!('geolocation' in navigator) || !navigator.geolocation) {
      state.gpsErr = true;
      state.permBlocked = true;
      state.statusKind = 'noGeo';
      updateLocationUi();
      openFallback(true);
      return;
    }
    stopWatch();
    state.source = 'none';
    state.sourceName = '';
    state.gpsErr = false;
    state.permBlocked = false;
    state.statusKind = 'wait';
    updateLocationUi(); // "위치 확인 중…" 표시 · 안내 카드 숨김 · GPS 다시 찾기 숨김
    try {
      state.watchId = navigator.geolocation.watchPosition(onGpsOk, onGpsErr, {
        enableHighAccuracy: true, timeout: 12000, maximumAge: 0
      });
    } catch (e) {
      onGpsErr({ code: 2 });
    }
  }
  function onGpsOk(pos) {
    if (state.source === 'manual' || state.source === 'example') return; // 직접 입력·예시 유지
    var c = pos && pos.coords;
    if (!c || !isFinite(c.latitude) || !isFinite(c.longitude)) return;
    state.gpsErr = false;
    state.permBlocked = false;
    state.statusKind = 'wait';
    setLocation(c.latitude, c.longitude, c.accuracy, 'gps', '', c.altitude, c.altitudeAccuracy);
  }
  function onGpsErr(err) {
    if (state.source === 'manual' || state.source === 'example') return;
    var code = err && err.code;
    if (state.source === 'gps' && code !== 1) return; // 이미 위치를 받은 뒤 일시적 오류는 마지막 위치 유지
    state.gpsErr = true;
    if (code === 1) {
      state.permBlocked = true;
      state.statusKind = 'errDenied';
    } else if (code === 3) {
      if (state.lat === null) { state.permBlocked = true; state.statusKind = 'errTimeout'; }
      else return;
    } else {
      if (state.lat === null) { state.permBlocked = true; state.statusKind = 'errOther'; }
      else return;
    }
    updateStatusUi();
    updatePermCard();
    openFallback(true);
  }

  /* ── 예시 · 직접 입력 ───────────────────────────────────── */
  function openFallback(force) {
    var d = $('fallbackDetails');
    if (!d) return;
    setTab('tools'); // 예시·직접 입력은 도구·QR 탭에 있으므로 그곳으로 이동
    d.open = true;
    if (force) {
      try { d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    }
  }
  function exampleName(btn) {
    var key = btn.getAttribute('data-ex');
    if (key === 'suwan') return t('exSuwan');
    if (key === 'seoul') return t('exSeoul');
    return btn.getAttribute('data-name') || '';
  }
  function applyExample(btn) {
    var lat = parseFloat(btn.getAttribute('data-lat'));
    var lng = parseFloat(btn.getAttribute('data-lng'));
    var name = exampleName(btn);
    if (!isFinite(lat) || !isFinite(lng)) return;
    stopWatch();
    state.gpsErr = false;
    state.permBlocked = false;
    state.statusKind = 'wait';
    setLocation(lat, lng, null, 'example', name);
    toast(fmt(t('toastExampleApplied'), { name: name }));
  }
  function applyManual() {
    var latRaw = String($('inLat').value).trim();
    var lngRaw = String($('inLng').value).trim();
    var lat = NaN, lng = NaN;
    if (!lngRaw) {
      // 위도 칸에 "35.1905, 126.8240"처럼 한 번에 붙여 넣은 경우도 허용
      var m = latRaw.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
      if (m) { lat = parseFloat(m[1]); lng = parseFloat(m[2]); }
    } else {
      lat = parseFloat(latRaw.replace(',', '.'));
      lng = parseFloat(lngRaw.replace(',', '.'));
    }
    if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      toast(t('toastInvalidCoord'));
      return;
    }
    stopWatch();
    state.gpsErr = false;
    state.permBlocked = false;
    state.statusKind = 'wait';
    setLocation(lat, lng, null, 'manual', '');
    $('fallbackDetails').open = false;
    toast(t('toastManualApplied'));
  }

  /* ── 지도 앱 선택 (KO: 구글맵·카카오맵·네이버지도·카카오내비 / EN·JA: 구글맵) ── */
  function updateMapChips() {
    var chips = document.querySelectorAll('.map-chips .chip');
    var wrap = $('mapChips');
    if (wrap) wrap.classList.toggle('single', lang !== 'ko');
    for (var i = 0; i < chips.length; i++) {
      var key = chips[i].getAttribute('data-map');
      var show = (lang === 'ko') || (key === 'google');
      chips[i].hidden = !show;
      var on = show && key === state.map;
      chips[i].classList.toggle('is-on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    $('mapNameText').textContent = mapName(state.map);
    var qmb = $('qrMapBadge'); if (qmb) qmb.textContent = mapName(state.map);
  }
  function setMap(mapKey, announce) {
    if (!MAPS[mapKey]) mapKey = 'google';
    if (lang !== 'ko') mapKey = 'google'; // EN/JA 는 구글맵 기본
    state.map = mapKey;
    if (lang === 'ko') {
      state.koMap = mapKey;
      try { localStorage.setItem(LS_MAP, mapKey); } catch (e) {}
    }
    updateMapChips();
    renderQr();
    updateGuardianLinks();
    if (announce && state.lat !== null) toast(fmt(t('toastMapChanged'), { name: mapName(mapKey) }));
  }

  /* ── 언어 전환 (KO · EN · JA) ───────────────────────────── */
  function detectLang() {
    try {
      var q = new URLSearchParams(window.location.search).get('lang');
      if (q && LANGS.indexOf(q) >= 0) return q;
    } catch (e) {}
    try {
      var saved = localStorage.getItem(LS_LANG);
      if (saved && LANGS.indexOf(saved) >= 0) return saved;
    } catch (e) {}
    var nav = String(navigator.language || 'ko').toLowerCase();
    if (nav.indexOf('ko') === 0) return 'ko';
    if (nav.indexOf('ja') === 0) return 'ja';
    return 'en';
  }
  function updateLangBtn() {
    var b = $('btnLang');
    if (!b) return;
    b.textContent = lang.toUpperCase();
    b.setAttribute('aria-label', t('langAria') + ' · ' + LANG_NAMES[lang]);
  }
  function updateCalls() {
    var d = I18N[lang] || I18N.ko;
    var c119 = $('call119'), c112 = $('call112');
    $('call119Num').textContent = d.call119Num;
    $('call119Lb').textContent = d.call119Lb;
    c119.setAttribute('href', d.call119Href);
    c119.setAttribute('aria-label', d.call119Aria);
    var single = (lang === 'en'); // EN: 911 단일 초대형 버튼
    $('calls').classList.toggle('single', single);
    c112.hidden = single;
    $('call112Num').textContent = d.call112Num;
    $('call112Lb').textContent = d.call112Lb;
    c112.setAttribute('href', d.call112Href);
    c112.setAttribute('aria-label', d.call112Aria);
  }
  function applyI18n() {
    var d = I18N[lang] || I18N.ko;
    document.documentElement.setAttribute('lang', lang);
    document.title = d.docTitle;
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', d.metaDesc);
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-i18n');
      if (d[k] !== undefined) nodes[i].textContent = d[k];
    }
    var htmls = document.querySelectorAll('[data-i18n-html]');
    for (var j = 0; j < htmls.length; j++) {
      var kh = htmls[j].getAttribute('data-i18n-html');
      if (d[kh] !== undefined) htmls[j].innerHTML = d[kh];
    }
    var phs = document.querySelectorAll('[data-i18n-ph]');
    for (var p = 0; p < phs.length; p++) {
      var kp = phs[p].getAttribute('data-i18n-ph');
      if (d[kp] !== undefined) phs[p].setAttribute('placeholder', d[kp]);
    }
    var ars = document.querySelectorAll('[data-i18n-aria]');
    for (var a = 0; a < ars.length; a++) {
      var ka = ars[a].getAttribute('data-i18n-aria');
      if (d[ka] !== undefined) ars[a].setAttribute('aria-label', d[ka]);
    }
    var tts = document.querySelectorAll('[data-i18n-title]');
    for (var tt = 0; tt < tts.length; tt++) {
      var kt = tts[tt].getAttribute('data-i18n-title');
      if (d[kt] !== undefined) tts[tt].setAttribute('title', d[kt]);
    }
    // 예시 버튼 이름
    var exs = document.querySelectorAll('.ex-btn');
    for (var e2 = 0; e2 < exs.length; e2++) {
      var key = exs[e2].getAttribute('data-ex');
      if (key === 'suwan') exs[e2].textContent = d.exSuwan;
      else if (key === 'seoul') exs[e2].textContent = d.exSeoul;
    }
    updateCalls();
    updateLangBtn();
  }
  function setLang(next, save) {
    if (LANGS.indexOf(next) < 0) next = 'ko';
    lang = next;
    if (save) { try { localStorage.setItem(LS_LANG, lang); } catch (e) {} }
    state.map = (lang === 'ko') ? (state.koMap || 'google') : 'google';
    state.qrKey = '';
    applyI18n();
    renderSituationUi();
    renderGuardians();
    renderPlaceUi();
    updateMapChips();
    updateLocationUi();
    updateToolUi();
    renderQr();
    updateLangBtn();
    if (lastComposite) {
      $('previewMeta').textContent = (lastComposite.kind === 'photo') ? t('previewMetaPhoto') : t('previewMetaCard');
    }
  }
  function rotateLang() {
    var i = LANGS.indexOf(lang);
    setLang(LANGS[(i + 1) % LANGS.length], true);
  }

  /* ── 보호자 연락처 (최대 3명 · localStorage) ─────────────── */
  function loadGuardians() {
    try {
      var raw = JSON.parse(localStorage.getItem(LS_GUARDIANS) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (g) {
        return g && typeof g.name === 'string' && typeof g.phone === 'string' && g.name && g.phone;
      }).slice(0, MAX_GUARDIANS);
    } catch (e) { return []; }
  }
  function saveGuardians() {
    try { localStorage.setItem(LS_GUARDIANS, JSON.stringify(guardians)); } catch (e) {}
  }
  function digitsPhone(p) { return String(p || '').replace(/[^\d+]/g, ''); }
  function smsHref(g) {
    var num = digitsPhone(g.phone);
    if (state.lat === null) return 'sms:' + num;
    return 'sms:' + num + '?body=' + encodeURIComponent(
      buildSmsBody(state.lat, state.lng, state.acc, state.map, fmtDateTime(new Date()))
    );
  }
  function renderGuardians() {
    var list = $('guardianList');
    list.textContent = '';
    $('guardianCount').textContent = guardians.length + '/' + MAX_GUARDIANS;
    $('guardianHint').hidden = guardians.length > 0;
    guardians.forEach(function (g, idx) {
      var a = document.createElement('a');
      a.className = 'guardian-btn';
      a.href = 'sms:' + digitsPhone(g.phone);
      a.setAttribute('data-idx', String(idx));
      a.setAttribute('data-phone', digitsPhone(g.phone));
      a.setAttribute('aria-label', fmt(t('guardianAriaSend'), { name: g.name }));

      var ico = document.createElement('span'); ico.className = 'g-ico'; ico.setAttribute('aria-hidden', 'true'); ico.textContent = '📱';
      var nm = document.createElement('span'); nm.className = 'g-name'; nm.textContent = g.name;
      var ph = document.createElement('span'); ph.className = 'g-phone'; ph.textContent = g.phone;
      var go = document.createElement('span'); go.className = 'g-go'; go.textContent = t('guardianGo');
      a.appendChild(ico); a.appendChild(nm); a.appendChild(ph); a.appendChild(go);
      a.addEventListener('click', function (ev) {
        if (state.lat === null) { ev.preventDefault(); toast(t('toastNeedLocationShort')); return; }
        a.href = smsHref(g); // 누르는 순간의 최신 시각·상황으로 갱신
      });
      list.appendChild(a);
    });
    $('btnEditGuardians').textContent = guardians.length === 0 ? t('btnAddGuardians') : t('btnManageGuardians');
    updateGuardianLinks();
    renderGuardianManage();
  }
  function updateGuardianLinks() {
    var links = document.querySelectorAll('.guardian-btn');
    for (var i = 0; i < links.length; i++) {
      var g = guardians[+links[i].getAttribute('data-idx')];
      if (g) links[i].href = smsHref(g);
    }
    updateCallGuardian();
  }
  // 첫 화면 원터치 전화 줄의 보호자 버튼 (보호자 있으면 첫 보호자 SMS · 없으면 등록 모달)
  function updateCallGuardian() {
    var el = $('callGuardian');
    if (!el) return;
    var lb = $('callGuardianLb');
    if (lb) lb.textContent = t('callGuardianLb');
    el.setAttribute('aria-label', t('callGuardianAria'));
    var has = guardians.length > 0;
    el.classList.toggle('has-guardian', has);
    el.setAttribute('href', has ? smsHref(guardians[0]) : '#');
  }
  function renderGuardianManage() {
    var box = $('gManageList');
    if (!box) return;
    box.textContent = '';
    if (guardians.length === 0) {
      var p = document.createElement('p');
      p.className = 'guardian-hint';
      p.textContent = t('guardianEmpty');
      box.appendChild(p);
    }
    guardians.forEach(function (g, idx) {
      var row = document.createElement('div'); row.className = 'g-row';
      var nm = document.createElement('span'); nm.className = 'g-name'; nm.textContent = g.name;
      var ph = document.createElement('span'); ph.className = 'g-phone'; ph.textContent = g.phone;
      var del = document.createElement('button'); del.type = 'button'; del.textContent = t('btnDelete');
      del.setAttribute('aria-label', fmt(t('toastGuardianDeleted'), { name: g.name }));
      del.addEventListener('click', function () {
        guardians.splice(idx, 1);
        saveGuardians();
        renderGuardians();
        toast(fmt(t('toastGuardianDeleted'), { name: g.name }));
      });
      row.appendChild(nm); row.appendChild(ph); row.appendChild(del);
      box.appendChild(row);
    });
    var full = guardians.length >= MAX_GUARDIANS;
    $('gName').disabled = full;
    $('gPhone').disabled = full;
    $('btnAddGuardian').disabled = full;
    $('btnAddGuardian').textContent = full ? t('btnAddGuardianFull') : t('btnAddGuardian');
  }
  function addGuardian() {
    if (guardians.length >= MAX_GUARDIANS) {
      toast(t('toastGuardianMax'));
      return;
    }
    var name = $('gName').value.trim();
    var phone = $('gPhone').value.trim();
    if (!name) { toast(t('toastNameEmpty')); $('gName').focus(); return; }
    if (!/^[0-9+\-\s()]{3,20}$/.test(phone)) { toast(t('toastPhoneBad')); $('gPhone').focus(); return; }
    guardians.push({ name: name.slice(0, 20), phone: phone });
    saveGuardians();
    renderGuardians();
    $('gName').value = '';
    $('gPhone').value = '';
    toast(fmt(t('toastGuardianSaved'), { name: name }));
  }

  /* ── 모달 ───────────────────────────────────────────────── */
  function openModal(id) {
    var m = $(id);
    if (!m) return;
    m.hidden = false;
    document.body.classList.add('modal-open');
  }
  function closeModal(id) {
    var m = $(id);
    if (!m) return;
    m.hidden = true;
    if (!document.querySelector('.modal:not([hidden])')) document.body.classList.remove('modal-open');
  }
  function closeAllModals() {
    closeModal('previewModal');
    closeModal('guardianModal');
  }

  /* ── 캔버스 텍스트 도우미 ───────────────────────────────── */
  function fitFont(ctx, text, weight, maxPx, maxWidth, family, align) {
    var px = maxPx;
    ctx.font = weight + ' ' + px + 'px ' + family;
    var w = ctx.measureText(text).width;
    if (w > maxWidth) {
      px = Math.max(12, Math.floor(px * maxWidth / w));
      ctx.font = weight + ' ' + px + 'px ' + family;
    }
    ctx.textAlign = align || 'left';
    return px;
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function drawCover(ctx, img, x, y, w, h) {
    var iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
    if (!iw || !ih) return;
    var scale = Math.max(w / iw, h / ih);
    var sw = w / scale, sh = h / scale;
    var sx = (iw - sw) / 2, sy = (ih - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  function loadImageFile(file) {
    return new Promise(function (resolve, reject) {
      if (window.createImageBitmap) {
        createImageBitmap(file, { imageOrientation: 'from-image' }).then(resolve, function () {
          loadViaImg(file).then(resolve, reject);
        });
        return;
      }
      loadViaImg(file).then(resolve, reject);
    });
  }
  function loadViaImg(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode failed')); };
      img.src = url;
    });
  }

  /* ── 합본 이미지 그리기 ─────────────────────────────────── */
  function wrapText(ctx, text, maxWidth, maxLines) {
    // 단어(공백) 경계 우선 줄바꿈 — 한국어·영어·일본어 모두 단어 중간 잘림 방지
    var lines = [], cur = '';
    var i = 0, n = text.length;
    while (i < n) {
      var j = i;
      var word = '';
      if (text.charAt(i) === ' ') { word = ' '; j = i + 1; }
      else {
        while (j < n && text.charAt(j) !== ' ') { word += text.charAt(j); j++; }
      }
      var test = cur + word;
      if (cur && ctx.measureText(test).width > maxWidth) {
        lines.push(cur.replace(/\s+$/, ''));
        if (maxLines && lines.length >= maxLines) { cur = ''; break; }
        cur = (word === ' ') ? '' : word;
        // 한 단어가 한 줄보다 길면 글자 단위로 쪼갠다
        if (cur && ctx.measureText(cur).width > maxWidth) {
          var part = '';
          for (var k = 0; k < cur.length; k++) {
            if (part && ctx.measureText(part + cur.charAt(k)).width > maxWidth) {
              lines.push(part);
              if (maxLines && lines.length >= maxLines) { part = ''; break; }
              part = cur.charAt(k);
            } else {
              part += cur.charAt(k);
            }
          }
          cur = part;
        }
      } else {
        cur = test;
      }
      i = j;
    }
    if (cur && cur.trim()) lines.push(cur.replace(/^\s+/, ''));
    if (maxLines && lines.length > maxLines) lines.length = maxLines;
    return lines;
  }

  // 하단 고대비 배너: "위급 위치 기록" · 상황 멘트 강조 · 촬영 시각 · GPS 좌표(6자리) · 정확도 · 흰 배경 대형 QR
  function drawPhotoBanner(ctx, now, top, bottom) {
    var url = currentUrl();
    var qr = makeQr(url);
    var timeStr = fmtDateTime(now);
    var coordS = coordStr(state.lat, state.lng);
    var accStr = fmtAcc(state.acc);
    var mName = mapName(state.map);
    var sit = situationObj();
    var bx = 48, lw = 572;

    // SOS 배지 + 제목 (언어별 자동 길이 맞춤)
    ctx.fillStyle = '#ff3b30';
    roundRectPath(ctx, bx, top + 34, 88, 42, 11); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 27px ' + FONT_KR;
    ctx.fillText('SOS', bx + 44, top + 64);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, t('canvasTitle'), '800', 48, 470, FONT_KR, 'left');
    ctx.fillText(t('canvasTitle'), bx + 102, top + 70);

    // 구분선
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(bx, top + 90, lw, 2);

    // 상황 멘트 강조 박스 (선택한 상황 10종 또는 기본 문구)
    var boxY = top + 100, boxH = 104;
    ctx.fillStyle = 'rgba(255,59,48,0.16)';
    roundRectPath(ctx, bx, boxY, lw, boxH, 16); ctx.fill();
    ctx.fillStyle = 'rgba(255,59,48,0.90)';
    roundRectPath(ctx, bx, boxY, 7, boxH, 4); ctx.fill();
    ctx.textAlign = 'left';
    if (sit) {
      ctx.fillStyle = '#ff9a92';
      ctx.font = '800 24px ' + FONT_KR;
      ctx.fillText(sit.emoji + ' ' + sit.label, bx + 22, boxY + 32);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px ' + FONT_KR;
      var lines = wrapText(ctx, sit.msg, lw - 44, 2);
      for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], bx + 22, boxY + 63 + i * 30);
    } else {
      ctx.fillStyle = '#ffffff';
      fitFont(ctx, t('defaultMent'), '800', 28, lw - 44, FONT_KR, 'left');
      ctx.fillText(t('defaultMent'), bx + 22, boxY + 62);
    }

    // 좌측 정보 열 (라벨 레드 · 값 화이트)
    var lx = bx;
    var ay = boxY + boxH + 30;
    function label(txt, y) {
      ctx.fillStyle = '#ff6b62';
      ctx.textAlign = 'left';
      ctx.font = '700 20px ' + FONT_KR;
      ctx.fillText(txt, lx, y);
    }

    // 촬영 시각
    label(t('canvasTimeLabel'), ay);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, timeStr, '800', 32, lw, FONT_MONO, 'left');
    ctx.fillText(timeStr, lx, ay + 44);

    // GPS 좌표 (소수점 6자리)
    label(t('canvasGpsLabel'), ay + 82);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, coordS, '800', 36, lw, FONT_MONO, 'left');
    ctx.fillText(coordS, lx, ay + 126);

    // 정확도 · 지도
    label(t('canvasAccLabel'), ay + 164);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, accStr + ' · ' + mName, '800', 28, lw, FONT_KR, 'left');
    ctx.fillText(accStr + ' · ' + mName, lx, ay + 202);

    // 작은 지도 링크
    ctx.fillStyle = '#8b8b97';
    fitFont(ctx, url, '700', 18, lw, FONT_MONO, 'left');
    ctx.fillText(url, lx, ay + 238);

    // 우측: 흰색 둥근 카드 + 대형 QR
    var qx = 652, qy = top + 94, qs = 380;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, qx, qy, qs, qs, 22); ctx.fill();
    drawQrBox(ctx, qr, qx, qy, qs, qs);

    // 하단 안내
    ctx.fillStyle = '#9a9aa6';
    fitFont(ctx, t('canvasFooterPhoto'), '700', 22, 984, FONT_KR, 'left');
    ctx.fillText(t('canvasFooterPhoto'), bx, bottom - 36);
  }

  function buildPhotoComposite(file) {
    return loadImageFile(file).then(function (img) {
      var now = new Date();
      var canvas = document.createElement('canvas');
      canvas.width = CW; canvas.height = CH;
      var ctx = canvas.getContext('2d');
      var PHOTO_H = 860;

      // 1) 배경
      ctx.fillStyle = '#07070a';
      ctx.fillRect(0, 0, CW, CH);

      // 2) 상단: 현장 사진 (꽉 차게 잘라 넣기)
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, CW, PHOTO_H); ctx.clip();
      drawCover(ctx, img, 0, 0, CW, PHOTO_H);
      ctx.restore();
      if (img.close) { try { img.close(); } catch (e) {} }

      // 사진 아래 자연스러운 페이드
      var grad = ctx.createLinearGradient(0, PHOTO_H - 90, 0, PHOTO_H);
      grad.addColorStop(0, 'rgba(7,7,10,0)');
      grad.addColorStop(1, 'rgba(7,7,10,0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, PHOTO_H - 90, CW, 90);

      // 3) 시그널 레드 구분선
      ctx.fillStyle = '#ff3b30';
      ctx.fillRect(0, PHOTO_H, CW, 10);

      // 4) 하단 배너
      drawPhotoBanner(ctx, now, PHOTO_H + 10, CH);

      return showComposite(canvas, 'photo');
    });
  }

  function buildCardCanvas() {
    var now = new Date();
    var canvas = document.createElement('canvas');
    canvas.width = CW; canvas.height = CH;
    var ctx = canvas.getContext('2d');

    // 딥 블랙 + 은은한 레드 글로우
    ctx.fillStyle = '#07070a';
    ctx.fillRect(0, 0, CW, CH);
    var g = ctx.createRadialGradient(CW / 2, 140, 20, CW / 2, 140, 760);
    g.addColorStop(0, 'rgba(255,59,48,0.32)');
    g.addColorStop(1, 'rgba(255,59,48,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CW, 900);

    // 상단 레드 바
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(0, 0, CW, 14);

    // 헤더
    ctx.fillStyle = '#ff3b30';
    roundRectPath(ctx, 72, 64, 104, 50, 14); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 32px ' + FONT_KR;
    ctx.fillText('SOS', 124, 100);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, t('canvasTitle'), '800', 60, 460, FONT_KR, 'left');
    ctx.fillText(t('canvasTitle'), 198, 112);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9a9aa6';
    fitFont(ctx, t('canvasAppName'), '700', 26, 360, FONT_KR, 'right');
    ctx.fillText(t('canvasAppName'), 1008, 106);

    // 상황 멘트 강조 박스 (선택한 상황 10종 또는 기본 문구)
    var sit = situationObj();
    var sbx = 72, sby = 148, sbw = 936, sbh = 96;
    ctx.fillStyle = 'rgba(255,59,48,0.16)';
    roundRectPath(ctx, sbx, sby, sbw, sbh, 18); ctx.fill();
    ctx.fillStyle = 'rgba(255,59,48,0.90)';
    roundRectPath(ctx, sbx, sby, 8, sbh, 4); ctx.fill();
    ctx.textAlign = 'left';
    if (sit) {
      ctx.fillStyle = '#ff9a92';
      ctx.font = '800 24px ' + FONT_KR;
      ctx.fillText(sit.emoji + ' ' + sit.label, sbx + 28, sby + 34);
      ctx.fillStyle = '#ffffff';
      fitFont(ctx, sit.msg, '800', 26, sbw - 56, FONT_KR, 'left');
      ctx.fillText(sit.msg, sbx + 28, sby + 72);
    } else {
      ctx.fillStyle = '#ffffff';
      fitFont(ctx, t('defaultMent'), '800', 30, sbw - 56, FONT_KR, 'left');
      ctx.fillText(t('defaultMent'), sbx + 28, sby + 58);
    }

    // 흰색 QR 카드 (900×900)
    var qx = 90, qy = 268, qs = 900;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, qx, qy, qs, qs, 40); ctx.fill();
    var qr = makeQr(currentUrl());
    drawQrBox(ctx, qr, qx, qy, qs, qs);

    var coordS = coordStr(state.lat, state.lng);
    var timeStr = fmtDateTime(now);
    var accStr = fmtAcc(state.acc);
    var mName = mapName(state.map);

    // 좌표 (크게)
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, coordS, '800', 54, 940, FONT_MONO, 'center');
    ctx.fillText(coordS, 540, 1244);

    // 시각
    ctx.fillStyle = '#e6e6ee';
    fitFont(ctx, timeStr, '700', 34, 940, FONT_MONO, 'center');
    ctx.fillText(timeStr, 540, 1306);

    // 정확도 · 지도
    ctx.fillStyle = '#b4b4c0';
    var accLine = t('canvasAccLabel') + ' ' + accStr + ' · ' + mName;
    fitFont(ctx, accLine, '700', 28, 940, FONT_KR, 'center');
    ctx.fillText(accLine, 540, 1360);

    // 하단 안내
    ctx.fillStyle = '#8a8a96';
    fitFont(ctx, t('canvasFooterCard'), '700', 23, 940, FONT_KR, 'center');
    ctx.fillText(t('canvasFooterCard'), 540, 1414);

    return canvas;
  }

  function buildCardOnly() {
    return showComposite(buildCardCanvas(), 'card');
  }

  /* ── 미리보기 모달 · 저장 · 공유 ─────────────────────────── */
  function scheduleRevoke(url) {
    setTimeout(function () {
      if (!lastComposite || lastComposite.blobUrl !== url) return;
      if ($('previewModal').hidden) {
        try { URL.revokeObjectURL(url); } catch (e) {}
        lastComposite.blobUrl = null;
      } else {
        scheduleRevoke(url); // 모달이 열려 있는 동안은 유지
      }
    }, 60000);
  }

  function makeCompositeData(canvas, kind) {
    var now = new Date();
    var filename = 'sos_qr_' + fmtCompact(now) + '.png';
    var dataUrl = canvas.toDataURL('image/png');
    if (dataUrl.indexOf('data:image/png;base64,') !== 0) return Promise.reject(new Error('dataurl'));
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) {
          // data URL → Blob 폴백
          try {
            var bin = atob(dataUrl.split(',')[1]);
            var arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            blob = new Blob([arr], { type: 'image/png' });
          } catch (e) { reject(e); return; }
        }
        // PNG 매직 바이트 검증: 89 50 4E 47
        blob.slice(0, 8).arrayBuffer().then(function (ab) {
          var h = new Uint8Array(ab);
          var magicOk = h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4E && h[3] === 0x47;
          if (!magicOk) { reject(new Error('magic')); return; }
          resolve({ filename: filename, kind: kind, blob: blob, dataUrl: dataUrl, createdAt: now.getTime() });
        }, reject);
      }, 'image/png');
    });
  }

  function setLastComposite(c) {
    if (lastComposite && lastComposite.blobUrl) scheduleRevoke(lastComposite.blobUrl);
    var blobUrl = URL.createObjectURL(c.blob);
    lastComposite = {
      filename: c.filename, kind: c.kind, blob: c.blob, blobUrl: blobUrl, dataUrl: c.dataUrl,
      width: CW, height: CH, magic: '89504e47', createdAt: c.createdAt
    };
    scheduleRevoke(blobUrl);
    return lastComposite;
  }

  function presentPreview(c) {
    var lc = setLastComposite(c);
    $('previewImg').src = lc.dataUrl;
    $('previewImg').setAttribute('data-filename', lc.filename);
    $('previewName').textContent = lc.filename;
    $('previewMeta').textContent = (lc.kind === 'photo') ? t('previewMetaPhoto') : t('previewMetaCard');
    openModal('previewModal');
  }

  function showComposite(canvas, kind) {
    return makeCompositeData(canvas, kind).then(function (c) {
      presentPreview(c);
      return true;
    }).catch(function () {
      toast(t('toastImageFail'));
      return false;
    });
  }

  // 🔗 위치 링크+상황 멘트를 텍스트만으로 즉시 공유 (files 없음 — 카톡·문자에서도 지도 링크가 그대로 전달)
  function shareTextPayload(text) {
    var p;
    try { p = navigator.share({ title: t('canvasTitle'), text: text }); } catch (e) { p = Promise.reject(e); }
    return p.then(function () {
      toast(t('toastLinkShared'));
      return 'shared';
    }, function (err) {
      if (err && err.name === 'AbortError') return 'abort'; // 사용자가 취소
      return copyText(text).then(function (ok) {
        toast(ok ? t('toastLinkCopied') : t('toastCopyFailed'));
        return ok ? 'copied' : 'failed';
      });
    });
  }

  // 사진(QR 카드·합본 PNG) 공유 — 안드로이드 카톡 등은 files와 함께 보낸 text(지도 링크)를 버리는 경우가 있어
  // 공유 호출 직전(같은 유저 제스처 안)에 지도 링크+멘트를 클립보드에 자동으로 복사해 둔다.
  function shareFileWithClipboard(payload, text) {
    var clipP = copyText(text);
    var p;
    try { p = navigator.share(payload); } catch (e) { p = Promise.reject(e); }
    return p.then(function () {
      return clipP.then(function (ok) {
        toast(ok ? t('toastShareLinkCopied') : t('toastShareOpened'));
      }, function () {
        toast(t('toastShareOpened'));
      });
    }, function (err) {
      clipP.catch(function () {});
      return Promise.reject(err);
    });
  }

  function shareLinkOnly() {
    if (!ensureLocationForComposite()) return;
    var text = buildShareText();
    if (navigator.share) return shareTextPayload(text);
    // navigator.share 미지원 → 클립보드 복사 + 토스트
    return copyText(text).then(function (ok) {
      toast(ok ? t('toastLinkCopied') : t('toastCopyFailed'));
    });
  }

  // ⚡ QR 카드 PNG 를 즉시 공유 (미지원 시 미리보기 + 링크 복사)
  function quickSend() {
    if (!ensureLocationForComposite()) return;
    makeCompositeData(buildCardCanvas(), 'card').then(function (c) {
      var file = null;
      try { file = new File([c.blob], c.filename, { type: 'image/png' }); } catch (e) {}
      var text = buildShareText();
      if (navigator.share) {
        var canFile = false;
        if (file && navigator.canShare) {
          try { canFile = navigator.canShare({ files: [file] }); } catch (e) { canFile = false; }
        }
        setLastComposite(c);
        if (canFile) {
          return shareFileWithClipboard({ files: [file], title: t('canvasTitle'), text: text }, text).then(function () {}, function (err) {
            if (err && err.name === 'AbortError') return; // 사용자가 취소
            presentPreview(c);
            return copyText(text).then(function (ok) {
              toast(ok ? t('toastQuickPreviewCopied') : t('toastQuickPreviewOnly'));
            });
          });
        }
        // 파일 공유를 지원하지 않는 브라우저 → 텍스트로만 공유
        return shareTextPayload(text).then(function (out) {
          if (out === 'failed') presentPreview(c);
        });
      }
      // navigator.share 미지원 → QR 카드 미리보기 + 위치 링크 복사 + SMS 안내
      presentPreview(c);
      return copyText(text).then(function (ok) {
        toast(ok ? t('toastQuickPreviewCopied') : t('toastQuickPreviewOnly'));
      });
    }).catch(function () {
      toast(t('toastImageFail'));
    });
  }

  function downloadLast() {
    var c = lastComposite;
    if (!c) return;
    var url = c.blobUrl;
    if (!url) {
      url = URL.createObjectURL(c.blob);
      c.blobUrl = url;
      scheduleRevoke(url);
    }
    var a = document.createElement('a');
    a.href = url;
    a.download = c.filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(fmt(t('toastSaveFile'), { filename: c.filename }));
  }

  function shareLast() {
    var c = lastComposite;
    if (!c) return;
    var body = buildShareText();
    if (navigator.share) {
      var file = null;
      try { file = new File([c.blob], c.filename, { type: 'image/png' }); } catch (e) {}
      var canFile = false;
      if (file && navigator.canShare) {
        try { canFile = navigator.canShare({ files: [file] }); } catch (e) { canFile = false; }
      }
      // PNG(QR 포함)와 함께 text에도 상황 멘트·클릭 가능한 지도 링크·좌표·시각을 전달.
      // 카톡 등이 files와 함께 온 text를 버려도 공유 직전 클립보드에 자동 복사해 둔다.
      if (canFile) {
        return shareFileWithClipboard({ files: [file], title: t('canvasTitle'), text: body }, body).then(function () { return true; }, function (e) {
          if (e && e.name === 'AbortError') return false; // 사용자가 취소
          toast(t('toastShareCancelErr'));
          downloadLast();
          return false;
        });
      }
      return shareTextPayload(body).then(function (out) { return out === 'shared'; });
    }
    toast(t('toastShareUnsupported'));
    downloadLast();
    return Promise.resolve(false);
  }

  /* ── 보조 신호: 사이렌 · 호루라기 (Web Audio) · 화면 점멸 ── */
  function ensureAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      try { audioCtx = new AC(); } catch (e) { return null; }
    }
    if (audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch (e) {}
    }
    return audioCtx;
  }
  function stopSound() {
    if (soundNodes && audioCtx) {
      try {
        var now = audioCtx.currentTime;
        var n = soundNodes;
        n.gain.gain.cancelScheduledValues(now);
        n.gain.gain.setValueAtTime(Math.max(0.0001, n.gain.gain.value), now);
        n.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        setTimeout(function () {
          try { n.osc.stop(); } catch (e) {}
          try { n.lfo.stop(); } catch (e) {}
          try { n.osc.disconnect(); n.lfo.disconnect(); n.gain.disconnect(); } catch (e) {}
        }, 120);
      } catch (e) {}
    }
    soundNodes = null;
    soundMode = null;
    try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) {}
    updateToolUi();
  }
  function startSound(mode) {
    var ctx = ensureAudio();
    if (!ctx) { toast(t('toastSoundUnsupported')); return; }
    stopSound();
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    var gain = ctx.createGain();
    if (mode === 'siren') {
      // 사이렌: 낮게-높게 반복되는 두 음 사이렌
      osc.type = 'sawtooth';
      osc.frequency.value = 880;
      lfo.type = 'triangle';
      lfo.frequency.value = 1.4;      // 초당 1.4회 상승·하강
      lfoGain.gain.value = 360;       // 520Hz ~ 1240Hz
    } else {
      // 호루라기: 높고 날카로운 휘슬 + 빠른 떨림
      osc.type = 'sine';
      osc.frequency.value = 2650;
      lfo.type = 'sine';
      lfo.frequency.value = 27;
      lfoGain.gain.value = 430;
    }
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.value = 0.0001;
    gain.gain.exponentialRampToValueAtTime(mode === 'siren' ? 0.5 : 0.42, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    lfo.start();
    soundNodes = { osc: osc, lfo: lfo, gain: gain, lfoGain: lfoGain };
    soundMode = mode;
    try { if (navigator.vibrate) navigator.vibrate([350, 150, 350, 150, 350]); } catch (e) {}
    updateToolUi();
  }
  function toggleSound(mode) {
    if (soundMode === mode) stopSound();
    else startSound(mode);
  }
  function setStrobe(on) {
    strobeOn = !!on;
    $('strobeOverlay').hidden = !strobeOn;
    document.body.classList.toggle('strobing', strobeOn);
    if (strobeOn) {
      try { $('strobeOverlay').focus({ preventScroll: true }); } catch (e) {}
    }
    updateToolUi();
  }
  function updateToolUi() {
    var sirenOn = soundMode === 'siren', whistleOn = soundMode === 'whistle';
    $('btnSiren').classList.toggle('on', sirenOn);
    $('btnSiren').setAttribute('aria-pressed', sirenOn ? 'true' : 'false');
    $('btnWhistle').classList.toggle('on', whistleOn);
    $('btnWhistle').setAttribute('aria-pressed', whistleOn ? 'true' : 'false');
    $('btnStrobe').classList.toggle('on', strobeOn);
    $('btnStrobe').setAttribute('aria-pressed', strobeOn ? 'true' : 'false');
    var any = sirenOn || whistleOn || strobeOn;
    var st = $('toolsState');
    st.textContent = any ? t('toolsOn') : t('toolsOff');
    st.classList.toggle('on', any);
  }

  /* ── 클립보드 ───────────────────────────────────────────── */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  /* ── 시계 (매초 시각 표시 · 문자 링크 시각 갱신) ─────────── */
  function tick() {
    $('timeText').textContent = fmtDateTime(new Date());
    updateGuardianLinks();
  }

  /* ── 첫 실행 비상 연락처 안내 (비차단형) ─────────────────── */
  function markSetupDone() {
    try { localStorage.setItem(LS_SETUP_DONE, '1'); } catch (e) {}
  }
  function dismissIntro() {
    markSetupDone();
    closeModal('introModal');
    toast(t('toastIntroSkipped'));
  }
  function maybeShowIntro() {
    if (guardians.length > 0) return;
    var done = false;
    try { done = localStorage.getItem(LS_SETUP_DONE) === '1'; } catch (e) {}
    if (done) return;
    setTimeout(function () {
      if (!$('previewModal').hidden || !$('guardianModal').hidden || strobeOn || !$('introModal').hidden) return;
      openModal('introModal');
    }, 500);
  }
  function saveIntroGuardian() {
    var name = $('introName').value.trim();
    var phone = $('introPhone').value.trim();
    if (!name) { toast(t('toastNameEmpty')); $('introName').focus(); return; }
    if (!/^[0-9+\-\s()]{3,20}$/.test(phone)) { toast(t('toastPhoneBad')); $('introPhone').focus(); return; }
    if (guardians.length >= MAX_GUARDIANS) { toast(t('toastGuardianMax')); return; }
    guardians.push({ name: name.slice(0, 20), phone: phone });
    saveGuardians();
    markSetupDone();
    $('introName').value = ''; $('introPhone').value = '';
    renderGuardians();
    closeModal('introModal');
    toast(fmt(t('toastGuardianSavedIntro'), { name: name }));
  }

  /* ── 이벤트 연결 ────────────────────────────────────────── */
  function bindEvents() {
    // 언어 순환 버튼 (KO → EN → JA → KO)
    $('btnLang').addEventListener('click', rotateLang);

    // 하단 2탭 (🚨 긴급 전송 / 🧰 도구·QR)
    $('tabSend').addEventListener('click', function () { setTab('send'); });
    $('tabTools').addEventListener('click', function () { setTab('tools'); });
    $('btnOpenQr').addEventListener('click', function () { setTab('tools'); });

    // 상단 보호자 설정 아이콘
    $('btnTopGuardian').addEventListener('click', function () {
      renderGuardianManage();
      openModal('guardianModal');
    });

    // 위치 힌트 칩 — 1단계 장소 · 2단계 층수(건물일 때만)
    var pchips = document.querySelectorAll('.pchip');
    for (var pi = 0; pi < pchips.length; pi++) {
      pchips[pi].addEventListener('click', function () { setPlace(this.getAttribute('data-place')); });
    }
    var fchips = document.querySelectorAll('.fchip');
    for (var fi = 0; fi < fchips.length; fi++) {
      fchips[fi].addEventListener('click', function () { setFloor(+this.getAttribute('data-floor')); });
    }

    // 원터치 전화 줄의 보호자 버튼 — 보호자 없으면 등록 모달
    $('callGuardian').addEventListener('click', function (ev) {
      if (guardians.length === 0) {
        ev.preventDefault();
        renderGuardianManage();
        openModal('guardianModal');
        return;
      }
      if (state.lat === null) { ev.preventDefault(); toast(t('toastNeedLocationShort')); return; }
      this.href = smsHref(guardians[0]);
    });

    // 지도 칩
    var chips = document.querySelectorAll('.map-chips .chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function () {
        setMap(this.getAttribute('data-map'), true);
      });
    }

    // 🔗 위치 링크+멘트 보내기 (파일 없이 텍스트만 공유)
    $('btnLinkShare').addEventListener('click', function () { shareLinkOnly(); });

    // ⚡ QR 카드 사진 보내기
    $('btnQuickSend').addEventListener('click', function () { quickSend(); });

    // 위급 상황 원터치 멘트 10종 (재클릭 시 해제 · 언제든 전환)
    var sitBtns = document.querySelectorAll('.sit-btn');
    for (var s = 0; s < sitBtns.length; s++) {
      sitBtns[s].addEventListener('click', function () {
        var idx = +this.getAttribute('data-sit');
        if (state.situation === idx) {
          setSituation(null);
          toast(t('toastSituationCleared'));
        } else {
          setSituation(idx);
          toast(fmt(t('toastSituationSelected'), { label: situations()[idx].label }));
        }
      });
    }

    // 첫 실행 비상 연락처 안내
    $('btnIntroSave').addEventListener('click', saveIntroGuardian);
    $('btnIntroSkip').addEventListener('click', dismissIntro);
    $('introPhone').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); saveIntroGuardian(); }
    });

    // 사진 선택
    $('btnPhotoHome').addEventListener('click', function () {
      if (!ensureLocationForComposite()) return;
      $('fileCamera').click();
    });
    $('btnPhoto').addEventListener('click', function () {
      if (!ensureLocationForComposite()) return;
      $('fileCamera').click();
    });
    $('btnAlbum').addEventListener('click', function () {
      if (!ensureLocationForComposite()) return;
      $('fileAlbum').click();
    });
    function onFileChange(ev) {
      var input = ev.target;
      var f = input.files && input.files[0];
      input.value = '';
      if (f) handlePhotoFile(f);
    }
    $('fileCamera').addEventListener('change', onFileChange);
    $('fileAlbum').addEventListener('change', onFileChange);
    $('btnCardOnly').addEventListener('click', function () {
      if (!ensureLocationForComposite()) return;
      buildCardOnly();
    });

    // 미리보기 모달 버튼
    $('btnDownload').addEventListener('click', downloadLast);
    $('btnShare').addEventListener('click', shareLast);
    $('btnPreviewCopy').addEventListener('click', function () {
      if (state.lat === null) { toast(t('toastNeedLocationShort')); return; }
      copyText(buildShareText()).then(function (ok) {
        toast(ok ? t('toastLinkCopied') : t('toastCopyFailed'));
      });
    });
    document.addEventListener('click', function (ev) {
      var tEl = ev.target && ev.target.closest ? ev.target.closest('[data-close]') : null;
      if (!tEl) return;
      var id = tEl.getAttribute('data-close');
      if (id === 'introModal') { dismissIntro(); return; }
      closeModal(id);
    });

    // 보호자 관리
    $('btnEditGuardians').addEventListener('click', function () {
      renderGuardianManage();
      openModal('guardianModal');
    });
    $('btnAddGuardian').addEventListener('click', addGuardian);
    $('gPhone').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); addGuardian(); }
    });

    // 위치 링크 복사 (선택한 상황 멘트 + 위치 링크 + 시각)
    $('btnCopyLink').addEventListener('click', function () {
      if (state.lat === null) { toast(t('toastNeedLocationShort')); return; }
      var text = buildCopyText();
      copyText(text).then(function (ok) {
        toast(ok ? t('toastCopied') : t('toastCopyFailed'));
      });
    });

    // 보조 도구
    $('btnSiren').addEventListener('click', function () { toggleSound('siren'); });
    $('btnWhistle').addEventListener('click', function () { toggleSound('whistle'); });
    $('btnStrobe').addEventListener('click', function () { setStrobe(!strobeOn); });
    $('strobeOverlay').addEventListener('click', function () { setStrobe(false); });
    $('strobeOverlay').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setStrobe(false); }
    });

    // 예시 · 직접 입력 · GPS 재시도 · 위치 권한 다시 요청
    $('btnGpsRetry').addEventListener('click', function () { startGps(); });
    $('btnPermRetry').addEventListener('click', function () { startGps(); });
    var exBtns = document.querySelectorAll('.ex-btn');
    for (var j = 0; j < exBtns.length; j++) {
      exBtns[j].addEventListener('click', function () { applyExample(this); });
    }
    $('btnManual').addEventListener('click', applyManual);
    $('inLng').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); applyManual(); }
    });

    // 키보드 ESC: 모달·점멸 종료
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (strobeOn) { setStrobe(false); return; }
        if (!$('introModal').hidden) { dismissIntro(); return; }
        closeAllModals();
      }
    });

    // 화면을 떠나면 소리·점멸 정리
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (soundMode) stopSound();
        if (strobeOn) setStrobe(false);
      }
    });
    window.addEventListener('pagehide', function () {
      if (soundMode) stopSound();
    });
  }

  function ensureLocationForComposite() {
    if (state.lat === null) {
      toast(t('toastNeedLocation'));
      openFallback(true);
      return false;
    }
    return true;
  }
  function handlePhotoFile(file) {
    if (!ensureLocationForComposite()) return;
    if (file.type && !/^image\//.test(file.type)) { toast(t('toastPickImage')); return; }
    buildPhotoComposite(file).catch(function () {
      toast(t('toastPhotoUnreadable'));
    });
  }

  /* ── 시작 ───────────────────────────────────────────────── */
  function init() {
    useUtf8Qr();
    lang = detectLang();
    guardians = loadGuardians();
    var savedMap = 'google';
    try { savedMap = localStorage.getItem(LS_MAP) || 'google'; } catch (e) {}
    if (!MAPS[savedMap]) savedMap = 'google';
    state.koMap = savedMap;
    state.map = (lang === 'ko') ? savedMap : 'google';

    applyI18n();
    renderSituationUi();
    renderGuardians();
    renderPlaceUi();
    setTab('send');
    bindEvents();
    updateMapChips();
    tick();
    setInterval(tick, 1000);
    updateLocationUi();
    renderQr();
    startGps(); // 앱 최초 로드 즉시 위치 권한 요청 · 실시간 GPS 수신 시작
    updateToolUi();
    updateLangBtn();
    maybeShowIntro(); // 0.5초 뒤 비차단형 비상 연락처 안내 (나중에 하기 가능)

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  // 테스트·확장용 읽기 전용 인터페이스
  window.SOSQR = {
    version: '2.0.0',
    getLang: function () { return lang; },
    setLang: function (next) { setLang(next, true); },
    situations: function () { return situations(); },
    defaultMent: function () { return t('defaultMent'); },
    mapUrl: buildMapUrl,
    smsBody: buildSmsBody,
    copyText: buildCopyText,
    shareText: buildShareText,
    setTab: function (name) { setTab(name); },
    setPlace: function (key) { setPlace(key); },
    setFloor: function (idx) { setFloor(idx); },
    getState: function () {
      return {
        lang: lang,
        lat: state.lat, lng: state.lng, acc: state.acc,
        alt: state.alt, altAcc: state.altAcc,
        place: state.place, floor: state.floor, tab: state.tab,
        source: state.source, sourceName: state.sourceName,
        map: state.map, koMap: state.koMap, url: state.url, modules: state.modules,
        situation: state.situation,
        gpsErr: state.gpsErr, permBlocked: state.permBlocked, statusKind: state.statusKind,
        sound: soundMode, strobe: strobeOn,
        guardianCount: guardians.length,
        introOpen: !$('introModal').hidden,
        permCardVisible: !$('permCard').hidden,
        lastComposite: lastComposite ? {
          filename: lastComposite.filename, kind: lastComposite.kind,
          width: lastComposite.width, height: lastComposite.height,
          magic: lastComposite.magic, hasBlobUrl: !!lastComposite.blobUrl
        } : null
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
