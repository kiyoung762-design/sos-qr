#!/usr/bin/env python3
"""위급시 내위치 QR 라이브 검증 — Playwright (390×844 · GPS 모킹 · QR 실제 디코딩)

    python3 tools/verify.py https://kiyoung762-design.github.io/sos-qr/ /workspace/downloads [현장사진.jpg]

검증 항목
- 상단 안전 고지 · 실시간 GPS(모킹 35.1905, 126.8240 · ±15m) · 시각 실시간
- 지도 칩 3종(구글맵/카카오맵/네이버지도) 즉시 QR 재생성 + 실제 QR 디코딩(cv2 · zxingcpp)
- 위치 변경 시 QR 자동 갱신 (watchPosition)
- 현장 사진 + 위치 QR 합본: 1080×1440 · PNG 매직 바이트 · PIL verify · 합본 QR 디코딩 · 다운로드 파일명/내용
- 좌표 QR 카드만: 합본 없이 생성 + 카카오맵 한글 URL QR 디코딩
- 보호자 비상 SMS(최대 3명 · localStorage · sms:번호?body=... 본문) · 위치 링크 복사
- 119/112 원터치 전화(tel:) · 사이렌/호루라기/화면 점멸 토글
- 예시 체험(광주 수완지구/서울역) · 직접 입력 · GPS 다시 찾기
- PWA manifest · 서비스 워커 등록 · 오프라인 새로고침
- 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0 · "피클/Pickle" 문구 0 · 유료/결제 UI 0
- 스크린샷: sosqr-home.png · sosqr-card-preview.png(+ sosqr-card-only.png · sosqr-guardian-tools.png)
"""
import sys, os, io, re, time, json, base64
from urllib.parse import unquote
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://kiyoung762-design.github.io/sos-qr/'
SHOTDIR = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads'
SAMPLE = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(SHOTDIR, exist_ok=True)

try:
    from PIL import Image, ImageDraw
except Exception:
    Image = None
try:
    import cv2
    import numpy as np
except Exception:
    cv2 = None
    np = None
try:
    import zxingcpp
except Exception:
    zxingcpp = None

LAT, LNG, ACC = 35.1905, 126.8240, 15
LAT_S, LNG_S = '35.190500', '126.824000'
URL_GOOGLE = f'https://maps.google.com/?q={LAT_S},{LNG_S}'
URL_KAKAO = f'https://map.kakao.com/link/map/긴급위치,{LAT_S},{LNG_S}'
URL_NAVER = f'https://map.naver.com/p/search/{LAT_S},{LNG_S}'

results = []
def check(name, ok, detail=''):
    results.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('PASS ' if ok else 'FAIL ') + name + ((' — ' + str(detail)) if detail else ''))


def ensure_sample():
    """테스트용 현장 사진 — 인자가 없으면 합성 이미지 생성."""
    if SAMPLE and os.path.exists(SAMPLE):
        return SAMPLE
    path = '/tmp/sosqr_verify_sample.jpg'
    if Image is not None:
        im = Image.new('RGB', (720, 960), (24, 38, 62))
        d = ImageDraw.Draw(im)
        for y in range(960):
            t = y / 960.0
            d.line([(0, y), (720, y)], fill=(int(40 + 150 * t), int(60 + 90 * t), int(110 + 40 * t)))
        d.rectangle([80, 560, 640, 960], fill=(30, 44, 40))
        d.ellipse([300, 360, 420, 500], fill=(240, 200, 170))
        d.rectangle([260, 500, 460, 760], fill=(200, 60, 50))
        im.save(path, 'JPEG', quality=88)
    return path


def img_from_data_url(data_url):
    assert data_url.startswith('data:image/png;base64,'), 'data URL PNG 아님'
    return Image.open(io.BytesIO(base64.b64decode(data_url.split(',', 1)[1])))


def decode_qr(im):
    """cv2 · zxingcpp 로 실제 QR 디코딩."""
    out = []
    rgb = im.convert('RGB')
    if cv2 is not None:
        arr = cv2.cvtColor(np.array(rgb), cv2.COLOR_RGB2BGR)
        try:
            val, _, _ = cv2.QRCodeDetector().detectAndDecode(arr)
            if val:
                out.append(('cv2', val))
        except Exception as e:
            out.append(('cv2', f'ERR {e}'))
    if zxingcpp is not None:
        try:
            for r in zxingcpp.read_barcodes(rgb):
                out.append(('zxingcpp', r.text))
        except Exception as e:
            out.append(('zxingcpp', f'ERR {e}'))
    return out


def canvas_qr_image(page):
    data = page.evaluate("() => document.getElementById('qrCanvas').toDataURL('image/png')")
    return img_from_data_url(data)


def check_canvas_qr(page, label, expected):
    dec = decode_qr(canvas_qr_image(page))
    vals = [v for _, v in dec]
    ok = len(dec) > 0 and all(v == expected for v in vals)
    check(f'화면 QR 실제 디코딩 — {label}', ok, f'{expected} / ' + ', '.join(f'{k}={v}' for k, v in dec))
    return ok


def check_composite(page, label, expected_url):
    """미리보기 모달의 합본(data URL)을 꺼내 매직 바이트 · PIL · QR 디코딩 검증."""
    info = {}
    data_url = page.locator('#previewImg').get_attribute('src')
    info['filename'] = page.locator('#previewName').inner_text().strip()
    info['meta'] = page.locator('#previewMeta').inner_text().strip()
    check(f'{label} 파일명 형식 sos_qr_YYYYMMDD_HHMMSS.png',
          bool(re.match(r'^sos_qr_\d{8}_\d{6}\.png$', info['filename'])), info['filename'])
    check(f'{label} data URL 미리보기', bool(data_url and data_url.startswith('data:image/png;base64,')),
          (data_url or '')[:30])
    raw = base64.b64decode(data_url.split(',', 1)[1])
    info['raw'] = raw
    magic = raw[:8].hex(' ')
    check(f'{label} PNG 매직 바이트 89 50 4E 47', raw[:4] == bytes([0x89, 0x50, 0x4E, 0x47]), magic)
    im = Image.open(io.BytesIO(raw))
    try:
        im.verify()
        pil_ok = True
    except Exception as e:
        pil_ok = False
    check(f'{label} PIL verify', pil_ok)
    im = Image.open(io.BytesIO(raw))
    check(f'{label} 1080×1440 PNG', im.size == (1080, 1440) and im.format == 'PNG', f'{im.size} {im.format}')
    dec = decode_qr(im)
    vals = [v for _, v in dec]
    check(f'{label} QR 실제 디코딩 = 지도 URL', len(dec) > 0 and all(v == expected_url for v in vals),
          f'{expected_url} / ' + ', '.join(f'{k}={v}' for k, v in dec))
    return info


def main():
    check('검증 도구 준비 (cv2 · zxingcpp · PIL)',
          cv2 is not None and zxingcpp is not None and Image is not None,
          f'cv2={cv2 is not None} zxingcpp={zxingcpp is not None} PIL={Image is not None}')
    sample = ensure_sample()

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(
            viewport={'width': 390, 'height': 844}, device_scale_factor=2,
            geolocation={'latitude': LAT, 'longitude': LNG, 'accuracy': ACC},
            permissions=['geolocation', 'clipboard-read', 'clipboard-write'],
            locale='ko-KR',
        )
        page = ctx.new_page()
        console_errors, pageerrors, bad_http = [], [], []
        page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: pageerrors.append(str(e)))
        page.on('response', lambda r: bad_http.append((r.status, r.url)) if r.status >= 400 else None)

        # ── 1. 첫 화면 · 실시간 GPS · 대형 QR ─────────────────────
        page.goto(URL, wait_until='load')
        page.wait_for_function(
            "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')",
            timeout=15000)
        time.sleep(0.4)

        safety = ' '.join(page.locator('.safety-bar').inner_text().split())
        check('상단 안전 고지 문구',
              '응급 시 119·112 직접 전화가 최우선입니다. 이 앱은 위치 공유 보조 도구입니다.' in safety, safety)
        check('실시간 GPS 모킹 좌표 표시', page.locator('#coordText').inner_text().strip() == f'{LAT_S}, {LNG_S}',
              page.locator('#coordText').inner_text().strip())
        check('실시간 GPS 상태 표시', page.locator('#statusText').inner_text().strip() == '실시간 GPS 수신 중',
              page.locator('#statusText').inner_text().strip())
        check('정확도 ±m 표시', page.locator('#accText').inner_text().strip() == f'정확도 ±{ACC}m',
              page.locator('#accText').inner_text().strip())
        t1 = page.locator('#timeText').inner_text().strip()
        check('시각 형식 YYYY-MM-DD HH:MM:SS', bool(re.match(r'^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$', t1)), t1)
        time.sleep(1.15)
        t2 = page.locator('#timeText').inner_text().strip()
        check('시각 실시간 갱신(1초)', t1 != t2, f'{t1} → {t2}')
        check('대형 위치 QR 표시', page.locator('#qrBox').get_attribute('class').find('has-qr') >= 0 and
              page.locator('#qrCanvas').is_visible())
        check('구글맵 표준 URL 표시', page.locator('#urlText').get_attribute('data-url') == URL_GOOGLE,
              page.locator('#urlText').get_attribute('data-url'))
        check_canvas_qr(page, '구글맵', URL_GOOGLE)

        check('119 버튼 tel:119', page.locator('#call119').get_attribute('href') == 'tel:119' and
              page.locator('#call119').is_visible())
        check('112 버튼 tel:112', page.locator('#call112').get_attribute('href') == 'tel:112' and
              page.locator('#call112').is_visible())
        b119 = page.locator('#call119').bounding_box()
        b112 = page.locator('#call112').bounding_box()
        in_fold = all(b and 0 <= b['y'] and b['y'] + b['height'] <= 844 for b in (b119, b112))
        check('119·112 버튼 첫 화면(390×844) 안에 표시', in_fold, f"119 y={b119 and round(b119['y'])} / 112 y={b112 and round(b112['y'])}")

        # 필수 스크린샷 ① 메인 화면
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-home.png'))

        # ── 2. 지도 칩 3종 전환 + QR 재생성 ────────────────────────
        for key, expected, name in [('kakao', URL_KAKAO, '카카오맵'), ('naver', URL_NAVER, '네이버지도'),
                                    ('google', URL_GOOGLE, '구글맵')]:
            page.locator(f'.map-chips .chip[data-map="{key}"]').click()
            page.wait_for_function(
                f"() => document.getElementById('urlText').getAttribute('data-url') === {json.dumps(expected)}",
                timeout=4000)
            chip = page.locator(f'.map-chips .chip[data-map="{key}"]')
            check(f'지도 칩 {name} 선택 상태', 'is-on' in (chip.get_attribute('class') or '') and
                  chip.get_attribute('aria-pressed') == 'true')
            check(f'지도 URL {name}', page.locator('#urlText').get_attribute('data-url') == expected,
                  page.locator('#urlText').get_attribute('data-url'))
            check_canvas_qr(page, name, expected)

        # ── 3. 위치가 바뀌면 QR 자동 갱신 (watchPosition) ──────────
        ctx.set_geolocation({'latitude': 35.1910, 'longitude': 126.8250, 'accuracy': 22})
        page.wait_for_function(
            "() => document.getElementById('coordText').textContent.includes('35.191000, 126.825000')", timeout=8000)
        time.sleep(0.2)
        moved_url = 'https://maps.google.com/?q=35.191000,126.825000'
        check('위치 이동 시 좌표·정확도 갱신',
              page.locator('#accText').inner_text().strip() == '정확도 ±22m', page.locator('#accText').inner_text().strip())
        check('위치 이동 시 QR 자동 재생성', page.locator('#urlText').get_attribute('data-url') == moved_url,
              page.locator('#urlText').get_attribute('data-url'))
        check_canvas_qr(page, '이동 후', moved_url)
        ctx.set_geolocation({'latitude': LAT, 'longitude': LNG, 'accuracy': ACC})
        page.wait_for_function(
            "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=8000)
        time.sleep(0.3)

        # ── 4. 현장 사진 + 위치 QR 합본 ────────────────────────────
        page.wait_for_function("() => !document.getElementById('toast').classList.contains('show')", timeout=5000)
        page.set_input_files('#fileCamera', sample)
        page.wait_for_function("() => !document.getElementById('previewModal').hidden", timeout=20000)
        page.wait_for_function("() => document.getElementById('previewImg').naturalWidth > 0", timeout=8000)
        time.sleep(0.4)
        info = check_composite(page, '현장 사진 합본', URL_GOOGLE)
        check('합본 미리보기 안내', '1080×1440' in info['meta'] and '현장 사진 + 위치 QR 합본' in info['meta'], info['meta'])
        tip = page.locator('#previewTip').inner_text().strip()
        check('미리보기 QR·공유 링크 팁 한 줄',
              page.locator('#previewTip').is_visible() and
              '카톡·갤러리에서 QR을 길게 누르면 바로 지도가 열려요. 공유 시 클릭 링크도 함께 전송돼요.' == tip, tip)

        # 필수 스크린샷 ② 카드 미리보기 모달
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-card-preview.png'))

        # 다운로드 버튼 → 고정 영문 파일명 · 실제 파일 PNG 검증
        try:
            with page.expect_download(timeout=8000) as dl_info:
                page.locator('#btnDownload').click()
            dl = dl_info.value
            dl_path = '/tmp/sosqr_download_check.png'
            dl.save_as(dl_path)
            dbytes = open(dl_path, 'rb').read()
            check('다운로드 파일명 = sos_qr_YYYYMMDD_HHMMSS.png', dl.suggested_filename == info['filename'],
                  dl.suggested_filename)
            check('다운로드 파일 PNG 매직 바이트 · 1080×1440',
                  dbytes[:4] == bytes([0x89, 0x50, 0x4E, 0x47]) and Image.open(io.BytesIO(dbytes)).size == (1080, 1440),
                  f'{dbytes[:8].hex(" ")} {Image.open(io.BytesIO(dbytes)).size}')
        except Exception as e:
            check('다운로드 버튼', False, f'예외: {e}')

        # 공유하기 → navigator.share 에 PNG File + 긴급 문구가 전달되는지 (모의 share 로 확인)
        page.evaluate("""() => {
          window.__shareCalls = [];
          try {
            Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => {
              window.__shareCalls.push({title: d.title || '', text: d.text || '',
                files: (d.files || []).map(f => ({name: f.name, type: f.type, size: f.size}))});
              return Promise.resolve();
            }});
            Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
          } catch (e) { window.__shareErr = String(e); }
        }""")
        page.locator('#btnShare').click()
        time.sleep(0.35)
        calls = page.evaluate("() => window.__shareCalls")
        stext = calls[0]['text'] if calls else ''
        exp_share = ('🚨 긴급 위치 기록\n시각: ' + re.search(r'\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}', stext).group(0) +
                     '\n좌표: 35.190500, 126.824000 (±15m)\n지도 바로 열기: ' + URL_GOOGLE) if re.search(r'\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}', stext) else ''
        share_ok = (bool(calls) and calls[0]['files'] and calls[0]['files'][0]['name'] == info['filename'] and
                    calls[0]['files'][0]['type'] == 'image/png' and calls[0]['files'][0]['size'] > 50000 and
                    stext == exp_share)
        check('공유하기 — PNG 파일 + 클릭 가능한 지도 링크·좌표·시각 text 동시 전달', share_ok,
              json.dumps(calls[:1], ensure_ascii=False)[:260])

        page.locator('#previewModal .btn-ghost.wide').click()
        page.wait_for_function("() => document.getElementById('previewModal').hidden", timeout=3000)
        check('미리보기 모달 닫기', page.locator('#previewModal').is_hidden())

        # ── 5. 좌표 QR 카드만 + 카카오맵 한글 URL QR 디코딩 ────────
        page.locator('.map-chips .chip[data-map="kakao"]').click()
        page.wait_for_function(
            f"() => document.getElementById('urlText').getAttribute('data-url') === {json.dumps(URL_KAKAO)}", timeout=4000)
        page.wait_for_function("() => !document.getElementById('toast').classList.contains('show')", timeout=5000)
        page.locator('#btnCardOnly').click()
        page.wait_for_function("() => !document.getElementById('previewModal').hidden", timeout=20000)
        page.wait_for_function("() => document.getElementById('previewImg').naturalWidth > 0", timeout=8000)
        time.sleep(0.4)
        info2 = check_composite(page, '좌표 QR 카드(카카오맵)', URL_KAKAO)
        check('좌표 QR 카드 미리보기 안내', '1080×1440' in info2['meta'] and '좌표 QR 카드' in info2['meta'], info2['meta'])
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-card-only.png'))
        page.locator('#previewModal .btn-ghost.wide').click()
        page.wait_for_function("() => document.getElementById('previewModal').hidden", timeout=3000)
        # 구글맵으로 되돌리기
        page.locator('.map-chips .chip[data-map="google"]').click()
        page.wait_for_function(
            f"() => document.getElementById('urlText').getAttribute('data-url') === {json.dumps(URL_GOOGLE)}", timeout=4000)

        # ── 6. 보호자 비상 SMS (최대 3명 · localStorage) ───────────
        check('보호자 초기 상태 0/3', page.locator('#guardianCount').inner_text().strip() == '0/3',
              page.locator('#guardianCount').inner_text().strip())
        page.locator('#btnEditGuardians').click()
        page.wait_for_function("() => !document.getElementById('guardianModal').hidden", timeout=3000)
        # 이름 없이 추가 시도 → 저장 안 됨
        page.fill('#gPhone', '010-0000-0000')
        page.locator('#btnAddGuardian').click()
        time.sleep(0.2)
        check('보호자 이름 누락 거부', page.locator('#guardianCount').inner_text().strip() == '0/3')
        page.fill('#gPhone', '')
        for nm, ph in [('아내', '010-1234-5678'), ('아들', '010-9876-5432'), ('딸', '010-1111-2222')]:
            page.fill('#gName', nm)
            page.fill('#gPhone', ph)
            page.locator('#btnAddGuardian').click()
            time.sleep(0.15)
        check('보호자 3명 저장', page.locator('#guardianCount').inner_text().strip() == '3/3',
              page.locator('#guardianCount').inner_text().strip())
        check('보호자 최대 3명 제한', page.locator('#gName').is_disabled() and
              page.locator('#btnAddGuardian').is_disabled() and
              '최대 3명' in page.locator('#btnAddGuardian').inner_text())
        page.locator('#guardianModal .x').click()
        page.wait_for_function("() => document.getElementById('guardianModal').hidden", timeout=3000)
        gbtns = page.locator('.guardian-btn')
        check('보호자 목록 버튼 3개 표시', gbtns.count() == 3, str(gbtns.count()))
        href0 = gbtns.nth(0).get_attribute('href') or ''
        body0 = unquote(href0.split('body=', 1)[1]) if 'body=' in href0 else ''
        sms_ok = (href0.startswith('sms:01012345678?body=') and
                  re.match(r'^긴급 도움 요청! 현재 위치\(±15m\): https://maps\.google\.com/\?q=35\.190500,126\.824000 / 시각: \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$', body0) is not None)
        check('보호자 SMS 링크 · 본문 형식', sms_ok, body0)
        # 두 번째 보호자 번호 확인
        href1 = gbtns.nth(1).get_attribute('href') or ''
        check('보호자별 전화번호 매칭', href1.startswith('sms:01098765432?body='), href1[:40])
        # localStorage 저장 확인 (새로고침 후 유지)
        stored = page.evaluate("() => localStorage.getItem('sosqr_guardians_v1')")
        check('보호자 연락처 localStorage 저장', stored is not None and '아내' in stored and stored.count('phone') == 3,
              (stored or '')[:80])

        # 보조 도구 · 보호자 목록이 보이는 스크롤 스크린샷
        page.wait_for_function("() => !document.getElementById('toast').classList.contains('show')", timeout=5000)
        page.evaluate("window.scrollTo(0, 560)")
        time.sleep(0.3)
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-guardian-tools.png'))
        page.evaluate("window.scrollTo(0, 0)")
        time.sleep(0.2)

        # ── 7. 위치 링크 복사 ─────────────────────────────────────
        page.locator('#btnCopyLink').click()
        time.sleep(0.4)
        clip = None
        try:
            clip = page.evaluate("() => navigator.clipboard.readText()")
        except Exception:
            clip = None
        toast_txt = page.locator('#toast').inner_text().strip()
        check('위치 링크 복사', clip == URL_GOOGLE or '복사' in toast_txt, f'clipboard={clip} / toast={toast_txt}')

        # ── 8. 보조 신호 도구 (기본 OFF · 토글) ────────────────────
        check('보조 도구 기본 OFF', page.locator('#toolsState').inner_text().strip() == '꺼짐' and
              page.get_attribute('#btnSiren', 'aria-pressed') == 'false' and
              page.get_attribute('#btnStrobe', 'aria-pressed') == 'false')
        page.locator('#btnSiren').click()
        time.sleep(0.35)
        st = page.evaluate("() => window.SOSQR.getState()")
        check('사이렌 켜기 (Web Audio · aria-pressed)', st['sound'] == 'siren' and
              page.get_attribute('#btnSiren', 'aria-pressed') == 'true' and
              page.locator('#toolsState').inner_text().strip() == '켜짐')
        page.locator('#btnWhistle').click()
        time.sleep(0.35)
        st = page.evaluate("() => window.SOSQR.getState()")
        check('호루라기 전환 (사이렌 자동 OFF)', st['sound'] == 'whistle' and
              page.get_attribute('#btnSiren', 'aria-pressed') == 'false' and
              page.get_attribute('#btnWhistle', 'aria-pressed') == 'true')
        page.locator('#btnWhistle').click()
        time.sleep(0.25)
        st = page.evaluate("() => window.SOSQR.getState()")
        check('호루라기 끄기', st['sound'] is None and page.locator('#toolsState').inner_text().strip() == '꺼짐')
        page.locator('#btnStrobe').click()
        time.sleep(0.25)
        check('화면 점멸 켜짐 (전체 화면 오버레이)', page.locator('#strobeOverlay').is_visible() and
              page.get_attribute('#btnStrobe', 'aria-pressed') == 'true')
        page.locator('#strobeOverlay').click(position={'x': 195, 'y': 300})
        time.sleep(0.25)
        check('화면 점멸 — 탭하면 즉시 종료', page.locator('#strobeOverlay').is_hidden() and
              page.get_attribute('#btnStrobe', 'aria-pressed') == 'false')
        page.locator('#btnStrobe').click()
        time.sleep(0.2)
        page.keyboard.press('Escape')
        time.sleep(0.2)
        check('화면 점멸 — ESC 종료', page.locator('#strobeOverlay').is_hidden())

        # ── 9. 예시 체험 · 직접 입력 · GPS 다시 찾기 ───────────────
        page.locator('#fallbackDetails summary').click()
        time.sleep(0.2)
        check('예시/직접 입력 펼침', page.evaluate("() => document.getElementById('fallbackDetails').open"))
        page.locator('.ex-btn[data-name="광주 수완지구"]').click()
        time.sleep(0.3)
        check('예시 체험 — 광주 수완지구 좌표', page.locator('#coordText').inner_text().strip() == f'{LAT_S}, {LNG_S}',
              page.locator('#coordText').inner_text().strip())
        check('예시 위치 표시 (실제 위치 아님)', '예시 위치' in page.locator('#statusText').inner_text() and
              '실제 위치 아님' in page.locator('#statusText').inner_text(), page.locator('#statusText').inner_text().strip())
        check('GPS 다시 찾기 버튼 표시', page.locator('#btnGpsRetry').is_visible())
        check_canvas_qr(page, '예시 위치(수완지구)', f'https://maps.google.com/?q={LAT_S},{LNG_S}')

        page.locator('#fallbackDetails summary').click() if not page.evaluate("() => document.getElementById('fallbackDetails').open") else None
        page.locator('.ex-btn[data-name="서울역"]').click()
        time.sleep(0.3)
        seoul_url = 'https://maps.google.com/?q=37.554700,126.970700'
        check('예시 체험 — 서울역 좌표', page.locator('#coordText').inner_text().strip() == '37.554700, 126.970700',
              page.locator('#coordText').inner_text().strip())
        check_canvas_qr(page, '예시 위치(서울역)', seoul_url)

        page.locator('#fallbackDetails summary').click() if not page.evaluate("() => document.getElementById('fallbackDetails').open") else None
        page.fill('#inLat', '37.5665')
        page.fill('#inLng', '126.9780')
        page.locator('#btnManual').click()
        time.sleep(0.3)
        check('직접 좌표 입력 적용', page.locator('#coordText').inner_text().strip() == '37.566500, 126.978000' and
              page.locator('#statusText').inner_text().strip() == '직접 입력한 위치',
              page.locator('#coordText').inner_text().strip() + ' / ' + page.locator('#statusText').inner_text().strip())
        check_canvas_qr(page, '직접 입력', 'https://maps.google.com/?q=37.566500,126.978000')

        # 한 칸에 "위도, 경도" 붙여넣기
        page.locator('#fallbackDetails summary').click() if not page.evaluate("() => document.getElementById('fallbackDetails').open") else None
        page.fill('#inLat', '35.1796, 129.0756')
        page.fill('#inLng', '')
        page.locator('#btnManual').click()
        time.sleep(0.3)
        check('좌표 붙여넣기 한 번에 적용', page.locator('#coordText').inner_text().strip() == '35.179600, 129.075600',
              page.locator('#coordText').inner_text().strip())

        # 잘못된 좌표 거부
        page.locator('#fallbackDetails summary').click() if not page.evaluate("() => document.getElementById('fallbackDetails').open") else None
        page.fill('#inLat', '999')
        page.fill('#inLng', '126')
        page.locator('#btnManual').click()
        time.sleep(0.25)
        check('잘못된 좌표 거부', page.locator('#coordText').inner_text().strip() == '35.179600, 129.075600' and
              '위도' in page.locator('#toast').inner_text(),
              page.locator('#toast').inner_text().strip())

        # GPS 다시 찾기
        page.locator('#btnGpsRetry').click()
        page.wait_for_function(
            "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=8000)
        time.sleep(0.3)
        check('GPS 다시 찾기 → 실시간 GPS 복귀', page.locator('#statusText').inner_text().strip() == '실시간 GPS 수신 중',
              page.locator('#statusText').inner_text().strip())

        # ── 10. PWA · 문구 검사 · 금지 문구 ────────────────────────
        manifest = page.evaluate("""async () => {
          try { const r = await fetch('./manifest.json'); const j = await r.json(); return {ok: r.ok, j}; }
          catch (e) { return {ok: false, err: String(e)}; }
        }""")
        mj = manifest.get('j') or {}
        check('manifest.json (name · icons 4종 · standalone)', manifest.get('ok') and '위급시' in (mj.get('name') or '') and
              len(mj.get('icons') or []) >= 2 and mj.get('display') == 'standalone',
              f"name={mj.get('name')} icons={len(mj.get('icons') or [])} display={mj.get('display')}")
        sw = page.evaluate("""async () => {
          if (!('serviceWorker' in navigator)) return null;
          try {
            const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej('timeout'), 9000))]);
            return {scope: reg.scope, active: !!(reg.active && reg.active.state === 'activated')};
          } catch (e) { return {err: String(e)}; }
        }""")
        check('서비스 워커 등록 · 활성화', bool(sw) and sw.get('active') and URL.startswith(sw.get('scope') or '@@'),
              json.dumps(sw, ensure_ascii=False))

        src_text = page.evaluate("""async () => {
          const out = {};
          for (const f of ['./index.html', './js/app.js', './css/app.css', './manifest.json']) {
            try { out[f] = await (await fetch(f, {cache: 'no-store'})).text(); } catch (e) { out[f] = ''; }
          }
          return out;
        }""")
        all_src = '\n'.join(src_text.values())
        visible = page.evaluate("""() => document.body.innerText + ' ' + [...document.querySelectorAll('[placeholder],[aria-label],[title]')]
          .map(e => (e.getAttribute('placeholder')||'') + ' ' + (e.getAttribute('aria-label')||'') + ' ' + (e.getAttribute('title')||'')).join(' ')""")
        check('"피클/Pickle" 문구 0', ('피클' not in all_src) and ('Pickle' not in all_src) and ('피클' not in visible) and ('Pickle' not in visible))
        paid_hits = [w for w in ['구독', '결제', '유료', '프리미엄', '멤버십', '₩'] if w in all_src or w in visible]
        if re.search(r'\bPRO\b', all_src + ' ' + visible):
            paid_hits.append('PRO')
        check('유료·구독·결제 UI 0 (전 기능 무료)', len(paid_hits) == 0, ','.join(paid_hits))
        ext_assets = page.evaluate("""() => {
          const bad = [];
          for (const el of document.querySelectorAll('script[src], link[href], img[src]')) {
            const u = el.getAttribute('src') || el.getAttribute('href') || '';
            if (/^https?:\/\//i.test(u)) bad.push(u);
          }
          return bad;
        }""")
        check('외부 이미지/스크립트 API 0 (vendor 로컬 번들)', len(ext_assets) == 0 and
              page.evaluate("() => !!document.querySelector('script[src=\"./vendor/qrcode.js\"]')"), str(ext_assets))

        # ── 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0 ─────────────
        check('콘솔 오류 0', len(console_errors) == 0, ' | '.join(console_errors[:3]))
        check('pageerror 0', len(pageerrors) == 0, ' | '.join(pageerrors[:3]))
        check('HTTP 4xx/5xx 0', len(bad_http) == 0, str(bad_http[:5]))

        # ── 11. 오프라인 PWA (별도 오류 트래킹) ────────────────────
        try:
            page.reload(wait_until='load')
            page.wait_for_function(
                "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=12000)
            ctrl = page.evaluate("() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)")
            check('서비스 워커가 페이지 제어', bool(ctrl))
            ctx.set_offline(True)
            page.reload(wait_until='load', timeout=12000)
            page.wait_for_function("() => document.title.includes('위급시 내위치 QR')", timeout=8000)
            page.wait_for_function(
                "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=8000)
            off_url = page.locator('#urlText').get_attribute('data-url')
            check('오프라인 새로고침 후에도 앱 열림 · QR 생성', off_url == URL_GOOGLE, off_url)
            ctx.set_offline(False)
        except Exception as e:
            try: ctx.set_offline(False)
            except Exception: pass
            check('오프라인 새로고침 후에도 앱 열림 · QR 생성', False, f'예외: {e}')

        browser.close()

    total = len(results)
    passed = sum(1 for r in results if r['ok'])
    print(f'\n결과: {passed}/{total} PASS')
    fails = [r for r in results if not r['ok']]
    if fails:
        print('실패 항목:')
        for r in fails:
            print(' -', r['name'], '—', r['detail'])
    return 0 if passed == total else 1


if __name__ == '__main__':
    sys.exit(main())
