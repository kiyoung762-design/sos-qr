/* 위급시 내위치 QR — 100% 브라우저 로컬 처리 (서버 전송 0)
   위치 QR · 현장 사진 합본 · 보호자 비상 문자 · 119/112 · 사이렌/호루라기/화면 점멸 */
(function () {
  'use strict';

  var MAX_GUARDIANS = 3;
  var LS_GUARDIANS = 'sosqr_guardians_v1';
  var LS_MAP = 'sosqr_map_v1';
  var CW = 1080, CH = 1440;

  var MAPS = {
    google: { name: '구글맵', build: function (la, ln) { return 'https://maps.google.com/?q=' + la + ',' + ln; } },
    kakao: { name: '카카오맵', build: function (la, ln) { return 'https://map.kakao.com/link/map/긴급위치,' + la + ',' + ln; } },
    naver: { name: '네이버지도', build: function (la, ln) { return 'https://map.naver.com/p/search/' + la + ',' + ln; } }
  };
  var FONT_KR = '"Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Nanum Gothic", sans-serif';
  var FONT_MONO = '"DejaVu Sans Mono", "Roboto Mono", ui-monospace, Menlo, Consolas, monospace';

  function $(id) { return document.getElementById(id); }

  var state = {
    lat: null, lng: null, acc: null,
    source: 'none', sourceName: '',
    map: 'google',
    watchId: null,
    gpsErr: false,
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

  /* ── 지도 URL · 문자 본문 ───────────────────────────────── */
  function buildMapUrl(lat, lng, mapKey) {
    var m = MAPS[mapKey] || MAPS.google;
    return m.build(lat.toFixed(6), lng.toFixed(6));
  }
  function currentUrl() {
    if (state.lat === null) return '';
    return buildMapUrl(state.lat, state.lng, state.map);
  }
  function currentSmsBody() {
    if (state.lat === null) return '';
    return buildSmsBody(state.lat, state.lng, state.acc, state.map, fmtDateTime(new Date()));
  }
  function buildSmsBody(lat, lng, acc, mapKey, time) {
    return '긴급 도움 요청! 현재 위치(' + fmtAcc(acc) + '): ' +
      buildMapUrl(lat, lng, mapKey) + ' / 시각: ' + time;
  }
  // 공유(navigator.share)용 문구 — PNG와 함께 클릭 가능한 지도 링크·좌표·시각을 함께 보낸다
  function buildShareText() {
    if (state.lat === null) return '';
    return '🚨 긴급 위치 기록\n' +
      '시각: ' + fmtDateTime(new Date()) + '\n' +
      '좌표: ' + coordStr(state.lat, state.lng) + ' (' + fmtAcc(state.acc) + ')\n' +
      '지도 바로 열기: ' + currentUrl();
  }

  /* ── 토스트 ─────────────────────────────────────────────── */
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2300);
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
      $('urlText').textContent = '위치를 받으면 지도 링크가 여기에 표시됩니다';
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
  function setPill(cls, text) {
    $('statusPill').className = 'status-pill ' + cls;
    $('statusText').textContent = text;
  }

  function updateLocationUi() {
    var has = state.lat !== null;
    $('coordText').textContent = has ? coordStr(state.lat, state.lng) : '--.------, ---.------';
    $('coordText').setAttribute('data-lat', has ? state.lat.toFixed(6) : '');
    $('coordText').setAttribute('data-lng', has ? state.lng.toFixed(6) : '');
    $('accText').textContent = '정확도 ' + fmtAcc(state.acc);
    $('mapNameText').textContent = (MAPS[state.map] || MAPS.google).name;

    if (state.source === 'gps') {
      setPill('gps', '실시간 GPS 수신 중');
      $('btnGpsRetry').hidden = true;
    } else if (state.source === 'example') {
      setPill('example', '예시 위치 · ' + (state.sourceName || '예시') + ' (실제 위치 아님)');
      $('btnGpsRetry').hidden = false;
    } else if (state.source === 'manual') {
      setPill('manual', '직접 입력한 위치');
      $('btnGpsRetry').hidden = false;
    } else if (state.gpsErr) {
      $('btnGpsRetry').hidden = false;
    }
    updateGuardianLinks();
  }

  function setLocation(lat, lng, acc, source, sourceName) {
    state.lat = +lat; state.lng = +lng;
    state.acc = (acc === null || acc === undefined || !isFinite(acc)) ? null : +acc;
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
      setPill('err', '이 브라우저는 위치 기능을 지원하지 않습니다');
      $('btnGpsRetry').hidden = false;
      openFallback(true);
      return;
    }
    stopWatch();
    state.source = 'none';
    state.sourceName = '';
    state.gpsErr = false;
    setPill('wait', '위치 확인 중…');
    $('btnGpsRetry').hidden = true;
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
    setLocation(c.latitude, c.longitude, c.accuracy, 'gps', '');
  }
  function onGpsErr(err) {
    if (state.source === 'manual' || state.source === 'example') return;
    var code = err && err.code;
    if (state.source === 'gps' && code !== 1) return; // 이미 위치를 받은 뒤 일시적 오류는 마지막 위치 유지
    state.gpsErr = true;
    if (code === 1) {
      setPill('err', '위치 권한 거부됨 · 아래에서 예시/직접 입력');
    } else if (code === 3) {
      if (state.lat === null) setPill('err', '위치를 찾지 못했습니다 · 예시/직접 입력');
      else return;
    } else {
      if (state.lat === null) setPill('err', '위치를 확인할 수 없습니다 · 예시/직접 입력');
      else return;
    }
    $('btnGpsRetry').hidden = false;
    openFallback(true);
  }

  /* ── 예시 · 직접 입력 ───────────────────────────────────── */
  function openFallback(force) {
    var d = $('fallbackDetails');
    if (!d) return;
    d.open = true;
    if (force) {
      try { d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    }
  }
  function applyExample(btn) {
    var lat = parseFloat(btn.getAttribute('data-lat'));
    var lng = parseFloat(btn.getAttribute('data-lng'));
    var name = btn.getAttribute('data-name') || '예시';
    if (!isFinite(lat) || !isFinite(lng)) return;
    stopWatch();
    state.gpsErr = false;
    setLocation(lat, lng, null, 'example', name);
    toast('예시 위치 적용 · ' + name + ' (실제 위치 아님)');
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
      toast('위도(-90~90) · 경도를 숫자로 정확히 입력해 주세요');
      return;
    }
    stopWatch();
    state.gpsErr = false;
    setLocation(lat, lng, null, 'manual', '');
    $('fallbackDetails').open = false;
    toast('직접 입력한 위치를 적용했습니다');
  }

  /* ── 지도 앱 선택 ───────────────────────────────────────── */
  function setMap(mapKey, announce) {
    if (!MAPS[mapKey]) mapKey = 'google';
    state.map = mapKey;
    try { localStorage.setItem(LS_MAP, mapKey); } catch (e) {}
    var chips = document.querySelectorAll('.map-chips .chip');
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute('data-map') === mapKey;
      chips[i].classList.toggle('is-on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    $('mapNameText').textContent = MAPS[mapKey].name;
    renderQr();
    updateGuardianLinks();
    if (announce && state.lat !== null) toast(MAPS[mapKey].name + ' QR로 바꿨습니다');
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
      a.setAttribute('aria-label', g.name + '님께 비상 위치 문자 보내기');

      var ico = document.createElement('span'); ico.className = 'g-ico'; ico.setAttribute('aria-hidden', 'true'); ico.textContent = '📱';
      var nm = document.createElement('span'); nm.className = 'g-name'; nm.textContent = g.name;
      var ph = document.createElement('span'); ph.className = 'g-phone'; ph.textContent = g.phone;
      var go = document.createElement('span'); go.className = 'g-go'; go.textContent = '문자';
      a.appendChild(ico); a.appendChild(nm); a.appendChild(ph); a.appendChild(go);
      a.addEventListener('click', function (ev) {
        if (state.lat === null) { ev.preventDefault(); toast('먼저 위치를 받아 주세요'); return; }
        a.href = smsHref(g); // 누르는 순간의 최신 시각으로 갱신
      });
      list.appendChild(a);
    });
    $('btnEditGuardians').textContent = guardians.length === 0 ? '＋ 보호자 연락처 추가' : '✏️ 보호자 연락처 관리';
    updateGuardianLinks();
    renderGuardianManage();
  }
  function updateGuardianLinks() {
    var links = document.querySelectorAll('.guardian-btn');
    for (var i = 0; i < links.length; i++) {
      var g = guardians[+links[i].getAttribute('data-idx')];
      if (g) links[i].href = smsHref(g);
    }
  }
  function renderGuardianManage() {
    var box = $('gManageList');
    if (!box) return;
    box.textContent = '';
    if (guardians.length === 0) {
      var p = document.createElement('p');
      p.className = 'guardian-hint';
      p.textContent = '저장된 보호자가 아직 없습니다.';
      box.appendChild(p);
    }
    guardians.forEach(function (g, idx) {
      var row = document.createElement('div'); row.className = 'g-row';
      var nm = document.createElement('span'); nm.className = 'g-name'; nm.textContent = g.name;
      var ph = document.createElement('span'); ph.className = 'g-phone'; ph.textContent = g.phone;
      var del = document.createElement('button'); del.type = 'button'; del.textContent = '삭제';
      del.setAttribute('aria-label', g.name + ' 연락처 삭제');
      del.addEventListener('click', function () {
        guardians.splice(idx, 1);
        saveGuardians();
        renderGuardians();
        toast(g.name + '님 연락처를 삭제했습니다');
      });
      row.appendChild(nm); row.appendChild(ph); row.appendChild(del);
      box.appendChild(row);
    });
    var full = guardians.length >= MAX_GUARDIANS;
    $('gName').disabled = full;
    $('gPhone').disabled = full;
    $('btnAddGuardian').disabled = full;
    $('btnAddGuardian').textContent = full ? '최대 3명 저장됨' : '추가';
  }
  function addGuardian() {
    if (guardians.length >= MAX_GUARDIANS) {
      toast('보호자 연락처는 최대 3명까지 저장할 수 있습니다');
      return;
    }
    var name = $('gName').value.trim();
    var phone = $('gPhone').value.trim();
    if (!name) { toast('이름을 입력해 주세요'); $('gName').focus(); return; }
    if (!/^[0-9+\-\s()]{3,20}$/.test(phone)) { toast('전화번호를 확인해 주세요'); $('gPhone').focus(); return; }
    guardians.push({ name: name.slice(0, 20), phone: phone });
    saveGuardians();
    renderGuardians();
    $('gName').value = '';
    $('gPhone').value = '';
    toast(name + '님 연락처를 저장했습니다');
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
      px = Math.max(14, Math.floor(px * maxWidth / w));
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
  // 하단 고대비 배너: "위급 위치 기록" · 촬영 시각 · GPS 좌표(6자리) · 정확도 · 흰 배경 대형 QR
  function drawPhotoBanner(ctx, now, top, bottom) {
    var W = CW;
    var url = currentUrl();
    var qr = makeQr(url);
    var timeStr = fmtDateTime(now);
    var coordS = coordStr(state.lat, state.lng);
    var accStr = fmtAcc(state.acc);
    var mapName = (MAPS[state.map] || MAPS.google).name;

    var bx = 48, by = top + 54; // 930 + 54 = 984

    // SOS 배지
    ctx.fillStyle = '#ff3b30';
    roundRectPath(ctx, bx, by, 104, 48, 12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 30px ' + FONT_KR;
    ctx.fillText('SOS', bx + 52, by + 34);

    // 제목
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 52px ' + FONT_KR;
    ctx.fillText('위급 위치 기록', bx + 122, by + 40);

    // 구분선
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(bx, by + 66, 572, 2);

    // 좌측 텍스트 열 (라벨 레드 · 값 화이트)
    var lx = bx, lw = 572;
    function label(txt, y) {
      ctx.fillStyle = '#ff6b62';
      ctx.textAlign = 'left';
      ctx.font = '700 24px ' + FONT_KR;
      ctx.fillText(txt, lx, y);
    }

    // 촬영 시각
    label('촬영 시각', top + 166);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, timeStr, '800', 38, lw, FONT_MONO, 'left');
    ctx.fillText(timeStr, lx, top + 210);

    // GPS 좌표 (소수점 6자리)
    label('GPS 좌표', top + 260);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, coordS, '800', 42, lw, FONT_MONO, 'left');
    ctx.fillText(coordS, lx, top + 306);

    // 정확도 · 지도
    label('정확도', top + 356);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, accStr + ' · ' + mapName, '800', 34, lw, FONT_KR, 'left');
    ctx.fillText(accStr + ' · ' + mapName, lx, top + 398);

    // 우측: 흰색 둥근 카드 + 대형 QR
    var qx = 652, qy = top + 52, qs = 380;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, qx, qy, qs, qs, 22); ctx.fill();
    drawQrBox(ctx, qr, qx, qy, qs, qs);

    // 하단 안내
    ctx.fillStyle = '#9a9aa6';
    ctx.textAlign = 'left';
    ctx.font = '700 24px ' + FONT_KR;
    ctx.fillText('QR 스캔 → 지도 열림 · 응급 시 119·112 직접 전화', bx, bottom - 38);
  }

  function buildPhotoComposite(file) {
    return loadImageFile(file).then(function (img) {
      var now = new Date();
      var canvas = document.createElement('canvas');
      canvas.width = CW; canvas.height = CH;
      var ctx = canvas.getContext('2d');
      var PHOTO_H = 920;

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

  function buildCardOnly() {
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
    roundRectPath(ctx, 72, 78, 110, 54, 14); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 34px ' + FONT_KR;
    ctx.fillText('SOS', 127, 117);
    ctx.textAlign = 'left';
    ctx.font = '800 64px ' + FONT_KR;
    ctx.fillText('위급 위치 기록', 206, 127);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9a9aa6';
    ctx.font = '700 26px ' + FONT_KR;
    ctx.fillText('위급시 내위치 QR', 1008, 119);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfcfda';
    ctx.font = '600 30px ' + FONT_KR;
    ctx.fillText('QR 스캔 → 지도에서 이 위치가 바로 열립니다', 72, 204);

    // 흰색 QR 카드 (900×900)
    var qx = 90, qy = 250, qs = 900;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, qx, qy, qs, qs, 40); ctx.fill();
    var qr = makeQr(currentUrl());
    drawQrBox(ctx, qr, qx, qy, qs, qs);

    var coordS = coordStr(state.lat, state.lng);
    var timeStr = fmtDateTime(now);
    var accStr = fmtAcc(state.acc);
    var mapName = (MAPS[state.map] || MAPS.google).name;

    // 좌표 (크게)
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, coordS, '800', 58, 940, FONT_MONO, 'center');
    ctx.fillText(coordS, 540, 1240);

    // 시각
    ctx.fillStyle = '#e6e6ee';
    fitFont(ctx, timeStr, '700', 36, 940, FONT_MONO, 'center');
    ctx.fillText(timeStr, 540, 1308);

    // 정확도 · 지도
    ctx.fillStyle = '#b4b4c0';
    fitFont(ctx, '정확도 ' + accStr + ' · ' + mapName, '700', 30, 940, FONT_KR, 'center');
    ctx.fillText('정확도 ' + accStr + ' · ' + mapName, 540, 1364);

    // 하단 안내
    ctx.fillStyle = '#8a8a96';
    fitFont(ctx, '응급 시 119·112 직접 전화가 최우선입니다', '700', 24, 940, FONT_KR, 'center');
    ctx.fillText('응급 시 119·112 직접 전화가 최우선입니다', 540, 1420);

    return showComposite(canvas, 'card');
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

  function showComposite(canvas, kind) {
    var now = new Date();
    var filename = 'sos_qr_' + fmtCompact(now) + '.png';
    var dataUrl = canvas.toDataURL('image/png');
    if (dataUrl.indexOf('data:image/png;base64,') !== 0) {
      toast('이미지 생성에 실패했습니다');
      return Promise.resolve(false);
    }
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) { resolve(blob); }, 'image/png');
    }).then(function (blob) {
      if (!blob) {
        // data URL → Blob 폴백
        var bin = atob(dataUrl.split(',')[1]);
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        blob = new Blob([arr], { type: 'image/png' });
      }
      // PNG 매직 바이트 검증: 89 50 4E 47
      return blob.slice(0, 8).arrayBuffer().then(function (ab) {
        var h = new Uint8Array(ab);
        var magicOk = h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4E && h[3] === 0x47;
        if (!magicOk) { toast('이미지 파일 검증 실패 · 다시 시도해 주세요'); return false; }

        if (lastComposite && lastComposite.blobUrl) scheduleRevoke(lastComposite.blobUrl);
        var blobUrl = URL.createObjectURL(blob);
        lastComposite = {
          filename: filename, kind: kind, blob: blob, blobUrl: blobUrl, dataUrl: dataUrl,
          width: CW, height: CH, magic: '89504e47', createdAt: now.getTime()
        };
        $('previewImg').src = dataUrl;
        $('previewImg').setAttribute('data-filename', filename);
        $('previewName').textContent = filename;
        $('previewMeta').textContent = CW + '×' + CH + ' PNG · ' +
          (kind === 'photo' ? '현장 사진 + 위치 QR 합본' : '좌표 QR 카드');
        openModal('previewModal');
        scheduleRevoke(blobUrl);
        return true;
      });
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
    toast('저장: ' + c.filename);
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
      // PNG(QR 포함)와 함께 text에도 클릭 가능한 지도 링크·좌표·시각을 전달
      var payload = canFile
        ? { files: [file], title: '위급 위치 기록', text: body }
        : { title: '위급 위치 기록', text: body };
      return navigator.share(payload).then(function () { return true; }, function (e) {
        if (e && e.name === 'AbortError') return false; // 사용자가 취소
        toast('공유를 열 수 없어 다운로드로 저장합니다');
        downloadLast();
        return false;
      });
    }
    toast('공유를 지원하지 않아 다운로드로 저장합니다');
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
    if (!ctx) { toast('이 브라우저는 소리를 지원하지 않습니다'); return; }
    stopSound();
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    var gain = ctx.createGain();
    if (mode === 'siren') {
      // 119 사이렌: 낮게-높게 반복되는 두 음 사이렌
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
    st.textContent = any ? '켜짐' : '꺼짐';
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

  /* ── 이벤트 연결 ────────────────────────────────────────── */
  function bindEvents() {
    // 지도 칩
    var chips = document.querySelectorAll('.map-chips .chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function () {
        setMap(this.getAttribute('data-map'), true);
      });
    }

    // 사진 선택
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
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('[data-close]') : null;
      if (t) closeModal(t.getAttribute('data-close'));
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

    // 위치 링크 복사
    $('btnCopyLink').addEventListener('click', function () {
      if (state.lat === null) { toast('먼저 위치를 받아 주세요'); return; }
      var url = currentUrl();
      copyText(url).then(function (ok) {
        toast(ok ? '위치 링크가 복사되었습니다' : '복사에 실패했습니다 · 링크를 길게 눌러 복사하세요');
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

    // 예시 · 직접 입력 · GPS 재시도
    $('btnGpsRetry').addEventListener('click', function () { startGps(); });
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
      toast('위치를 먼저 받아 주세요 · 아래 예시 체험 가능');
      openFallback(true);
      return false;
    }
    return true;
  }
  function handlePhotoFile(file) {
    if (!ensureLocationForComposite()) return;
    if (file.type && !/^image\//.test(file.type)) { toast('사진 파일을 선택해 주세요'); return; }
    buildPhotoComposite(file).catch(function () {
      toast('사진을 읽을 수 없습니다 · 다른 사진을 선택해 주세요');
    });
  }

  /* ── 시작 ───────────────────────────────────────────────── */
  function init() {
    useUtf8Qr();
    guardians = loadGuardians();
    var savedMap = 'google';
    try { savedMap = localStorage.getItem(LS_MAP) || 'google'; } catch (e) {}
    if (!MAPS[savedMap]) savedMap = 'google';
    setMap(savedMap, false);
    renderGuardians();
    bindEvents();
    tick();
    setInterval(tick, 1000);
    updateLocationUi();
    startGps();
    updateToolUi();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  // 테스트·확장용 읽기 전용 인터페이스
  window.SOSQR = {
    version: '1.0.0',
    mapUrl: buildMapUrl,
    smsBody: buildSmsBody,
    shareText: buildShareText,
    getState: function () {
      return {
        lat: state.lat, lng: state.lng, acc: state.acc,
        source: state.source, sourceName: state.sourceName,
        map: state.map, url: state.url, modules: state.modules,
        sound: soundMode, strobe: strobeOn,
        guardianCount: guardians.length,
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
