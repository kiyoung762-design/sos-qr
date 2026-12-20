#!/usr/bin/env python3
"""위급시 내위치 링크 라이브 검증 — Playwright (390×844 · GPS 모킹 · QR 실제 디코딩)

    python3 tools/verify.py https://kiyoung762-design.github.io/sos-qr/ /workspace/downloads [현장사진.jpg]

검증 항목 (v5 — 「위급시 내위치 링크」 첫 화면 초간단 리뉴얼)
- 앱 이름 「위급시 내위치 링크」 (title · h1 · manifest · canvasAppName) · EN SOS My Location Link · JA 緊急・現在地リンク
- 첫 화면(390×844) 초간단: 스크롤 0 · 내 위치 링크 + 좌표 요약 + 정확도 배지 + ↻ 갱신 · 내 위치 링크+멘트 보내기 · 📋 링크 복사 · 119·112·보호자 · 📷 현장 사진 합본 · QR 보기 · 버튼 14개 이하
- 하단 2탭: 🚨 긴급 전송 / 🧰 도구·QR — QR 코드·사진 합본·상황 10종·지도 4종·보호자·사이렌·예시 모두 도구·QR 탭에 100% 보존 (QR 보기 버튼 탭 이동)
- 위치 힌트 원터치 칩: 장소 4종(건물/야외·산/도로/물가) → 건물 선택 시 층수 7종 펼침 · [위치: 건물 · 6~10층] 공유·복사 자동 포함 · 다시 누르면 해제
- 고도: coords.altitude·altitudeAccuracy 실숫자일 때만 「고도 약 54m (±8m · 참고용)」 표시·공유·복사 / null이면 숨김
- 첫 실행 비상 연락처 안내(나중에 하기 가능) · 위치 권한 거부 카드 · 실시간 GPS(모킹) · 시각 실시간
- 위급 상황 원터치 멘트 10종(선택·전환·재클릭 해제) → 보호자 SMS · 위치 링크 복사 · 공유 text · 합본/카드 PNG 반영
- 지도 칩 3종+카카오내비 즉시 QR 재생성 + 실제 QR 디코딩(cv2 · zxingcpp) · 위치 변경 시 QR 자동 갱신
- 🔗 내 위치 링크+멘트 보내기(텍스트 전용 공유) · ⚡ QR 카드 사진 보내기(공유 직전 클립보드 자동 복사) · 미리보기 모달 [📋 링크 복사]
- 캐시 버전 갱신 (sw.js sosqr-shell-v5 · app.js?v=5 · app.css?v=5)
- 현장 사진 + 위치 QR 합본 / 좌표 QR 카드만 / 보호자 비상 SMS / 119·112·보호자 전화 / 사이렌·호루라기·점멸 / 예시·직접 입력 / GPS 다시 찾기
- PWA manifest · 서비스 워커 · 오프라인 새로고침 · EN(911) · JA(119·110) · 잔존 한글 0자 · 콘솔 오류 0 · 유료 UI 0 · 금지 문구 0
- 스크린샷: sosqr-v5-home.png · sosqr-v5-tools.png · sosqr-v5-en.png (+ sosqr-home.png · sosqr-card-preview.png · sosqr-situations.png · sosqr-guardian-tools.png · sosqr-card-only.png · sosqr-intro.png · sosqr-perm-card.png · sosqr-en.png · sosqr-en-card.png · sosqr-ja.png · sosqr-ja-card.png)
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
URL_KAKAO_NAVI = f'https://map.kakao.com/link/to/긴급위치,{LAT_S},{LNG_S}'

DEFAULT_MENT = '긴급 도움 요청! 현재 위치입니다.'
SITUATIONS = [
    ('🩹', '다쳤어요·응급', '심하게 다쳤습니다! 움직이기 어렵습니다. 빠른 구조 부탁드립니다.'),
    ('🚗', '교통사고', '교통사고가 발생했습니다. 현재 위치로 확인·지원 부탁드립니다.'),
    ('⛰️', '등산 조난·길 잃음', '산에서 길을 잃어 움직이기 어렵습니다. 현재 위치로 구조 요청합니다.'),
    ('🔥', '화재·연기 발견', '화재(연기)를 발견했습니다. 현재 위치 확인 및 119 신고 부탁드립니다.'),
    ('🆘', '위협·따라옴', '위협을 느끼고 있습니다. 지금 바로 연락·확인 부탁드립니다.'),
    ('🛗', '엘리베이터·갇힘', '실내/엘리베이터에 갇혔습니다. 현재 위치 확인·구조 요청합니다.'),
    ('🌊', '침수·낙석 위험', '주변이 침수/낙석 등 위험 상황입니다. 현재 위치 확인 부탁드립니다.'),
    ('😵', '어지러움·응급증상', '몸이 갑자기 안 좋아 움직이기 어렵습니다. 바로 연락·확인 부탁드립니다.'),
    ('🧒', '아이·가족 떨어짐', '긴급! 아이/가족과 떨어져 도움이 필요합니다. 현재 위치 확인 부탁드립니다.'),
    ('🚙', '차량 고장·정차', '차량이 고장 나 도로에 멈췄습니다. 현재 위치 확인 부탁드립니다.'),
]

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
    except Exception:
        pil_ok = False
    check(f'{label} PIL verify', pil_ok)
    im = Image.open(io.BytesIO(raw))
    check(f'{label} 1080×1440 PNG', im.size == (1080, 1440) and im.format == 'PNG', f'{im.size} {im.format}')
    dec = decode_qr(im)
    vals = [v for _, v in dec]
    check(f'{label} QR 실제 디코딩 = 지도 URL', len(dec) > 0 and all(v == expected_url for v in vals),
          f'{expected_url} / ' + ', '.join(f'{k}={v}' for k, v in dec))
    return info


def show_tools(page):
    """도구·QR 탭 열기 (이미 열려 있으면 그대로)."""
    if page.locator('#panelTools').is_hidden():
        page.locator('#tabTools').click()
        page.wait_for_function("() => !document.getElementById('panelTools').hidden", timeout=3000)
        time.sleep(0.25)


def show_send(page):
    """긴급 전송(첫 화면) 탭 열기 (이미 열려 있으면 그대로)."""
    if page.locator('#panelSend').is_hidden():
        page.locator('#tabSend').click()
        page.wait_for_function("() => !document.getElementById('panelSend').hidden", timeout=3000)
        time.sleep(0.25)


def ui_hangul(page):
    """KO/EN/JA 잔존 한글 검사 — 두 탭의 화면 텍스트 + title + placeholder/aria-label/title 속성 전체."""
    show_send(page)
    t1 = page.locator('body').inner_text()
    show_tools(page)
    t2 = page.locator('body').inner_text()
    attrs = page.evaluate("""() => [...document.querySelectorAll('[placeholder],[aria-label],[title]')]
      .map(e => (e.getAttribute('placeholder')||'') + ' ' + (e.getAttribute('aria-label')||'') + ' ' + (e.getAttribute('title')||'')).join(' ')""")
    show_send(page)
    return re.findall(r'[\uac00-\ud7a3]', t1 + ' ' + t2 + ' ' + attrs + ' ' + page.title())


def sms_re(ment, url, acc=ACC):
    return re.compile(r'^' + re.escape(ment) + r'\n현재 위치\(±' + str(acc) + r'm\): ' + re.escape(url) +
                      r' / 시각: \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$')


def share_re(ment_line, url, acc=ACC):
    return re.compile(r'^🚨 긴급 위치 기록\n' + re.escape(ment_line) +
                      r'\n시각: \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\n좌표: 35\.190500, 126\.824000 \(±' + str(acc) +
                      r'm\)\n지도 바로 열기: ' + re.escape(url) + r'$')


def guardian_href_body(page, idx=0):
    href = page.locator('.guardian-btn').nth(idx).get_attribute('href') or ''
    body = unquote(href.split('body=', 1)[1]) if 'body=' in href else ''
    return href, body


def wait_toast_gone(page, timeout=5000):
    try:
        page.wait_for_function("() => !document.getElementById('toast').classList.contains('show')", timeout=timeout)
    except Exception:
        pass
    time.sleep(0.25)  # 페이드 아웃(0.18s)까지 기다림


def stub_share(page):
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

        # ── 1. 첫 화면 · 위치 권한 즉시 요청 · 첫 실행 비상 연락처 안내 ─
        page.goto(URL, wait_until='load')
        page.wait_for_function(
            "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')",
            timeout=15000)
        # 첫 실행 안내 모달 (보호자 0명 · '나중에 하기' 전)
        page.wait_for_function("() => !document.getElementById('introModal').hidden", timeout=6000)
        intro_txt = ' '.join(page.locator('#introModal').inner_text().split())
        check('첫 실행 비상 연락처 안내 표시',
              '비상 시 누구에게 보낼까요?' in intro_txt and '먼저 등록해 두세요' in intro_txt and
              '최대 3명' in intro_txt and '기기에만 저장' in intro_txt, intro_txt[:110])
        check('첫 실행 안내 버튼 — 저장하고 시작 / 나중에 하기 (바로 쓰기)',
              page.locator('#btnIntroSave').inner_text().strip() == '저장하고 시작' and
              page.locator('#btnIntroSkip').inner_text().strip() == '나중에 하기 (바로 쓰기)')
        # 안내가 떠 있어도 위치 권한 요청·QR 생성은 이미 즉시 시작됨
        check('안내 중에도 GPS 즉시 수신 · 대형 QR 이미 생성',
              page.locator('#statusText').inner_text().strip() == '실시간 GPS 수신 중' and
              'has-qr' in (page.locator('#qrBox').get_attribute('class') or ''))
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-intro.png'))
        page.locator('#btnIntroSkip').click()
        page.wait_for_function("() => document.getElementById('introModal').hidden", timeout=3000)
        flag = page.evaluate("() => localStorage.getItem('sosqr_setup_done_v1')")
        check('「나중에 하기」 즉시 닫힘 · 다시 안 띄움 플래그 저장', flag == '1', str(flag))
        wait_toast_gone(page)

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
        # ── 1b. 첫 화면 초간단 리뉴얼 — "QR보다 링크가 주인공" ─────────
        show_send(page)
        check('앱 이름 「위급시 내위치 링크」 (title · h1)',
              '위급시 내위치 링크' in page.title() and
              page.locator('.brand h1').inner_text().strip() == '위급시 내위치 링크',
              page.title() + ' / ' + page.locator('.brand h1').inner_text().strip())
        check('첫 화면 주인공 — 「내 위치 링크」 라벨 + 링크 표시',
              page.locator('.hero-link-label').is_visible() and
              '내 위치 링크' in page.locator('.hero-link-label').inner_text() and
              page.locator('#urlText').is_visible() and
              page.locator('#urlText').inner_text().strip() == URL_GOOGLE,
              page.locator('#urlText').inner_text().strip())
        check('구글맵 표준 URL 표시', page.locator('#urlText').get_attribute('data-url') == URL_GOOGLE,
              page.locator('#urlText').get_attribute('data-url'))
        home_h = page.evaluate("() => document.documentElement.scrollHeight")
        check('첫 화면(390×844) 스크롤 없이 한눈에 (스크롤 높이 ≤ 844)', home_h <= 844, f'scrollHeight={home_h}')
        b_link = page.locator('#btnLinkShare').bounding_box()
        b_copy = page.locator('#btnCopyLink').bounding_box()
        b_photo = page.locator('#btnPhotoHome').bounding_box()
        b_qrob = page.locator('#btnOpenQr').bounding_box()
        b119 = page.locator('#call119').bounding_box()
        b112 = page.locator('#call112').bounding_box()
        bg = page.locator('#callGuardian').bounding_box()
        check('🔗 내 위치 링크+멘트 보내기 — 첫 화면 가장 큰 핵심 버튼',
              page.locator('#btnLinkShare').is_visible() and
              '내 위치 링크+멘트 보내기' in page.locator('#btnLinkShare').inner_text() and
              bool(b_link and 0 <= b_link['y'] and b_link['y'] + b_link['height'] <= 844 and b_link['height'] >= 60),
              f"y={b_link and round(b_link['y'])}..{b_link and round(b_link['y'] + b_link['height'])}")
        check('📋 링크 복사 · 📷 현장 사진 합본 · QR 보기 — 첫 화면 보조 버튼',
              page.locator('#btnCopyLink').is_visible() and page.locator('#btnCopyLink').inner_text().strip() == '📋 링크 복사' and
              page.locator('#btnPhotoHome').is_visible() and '현장 사진 합본' in page.locator('#btnPhotoHome').inner_text() and
              page.locator('#btnOpenQr').is_visible() and 'QR 보기' in page.locator('#btnOpenQr').inner_text() and
              all(b and 0 <= b['y'] and b['y'] + b['height'] <= 844 for b in (b_copy, b_photo, b_qrob)),
              f"copy y={b_copy and round(b_copy['y'])} photo y={b_photo and round(b_photo['y'])} qr y={b_qrob and round(b_qrob['y'])}")
        check('119·112·보호자 원터치 전화 3개 나란히 — 첫 화면(390×844) 안에 표시',
              all(b and 0 <= b['y'] and b['y'] + b['height'] <= 844 for b in (b119, b112, bg)) and
              page.locator('#callGuardian').inner_text().strip().endswith('보호자') and
              abs(b119['y'] - b112['y']) < 2 and abs(b112['y'] - bg['y']) < 2,
              f"119 y={b119 and round(b119['y'])} / 112 y={b112 and round(b112['y'])} / guardian y={bg and round(bg['y'])}")
        check('119 버튼 tel:119 · 112 버튼 tel:112',
              page.locator('#call119').get_attribute('href') == 'tel:119' and
              page.locator('#call112').get_attribute('href') == 'tel:112')
        vis_btn = page.evaluate("""() => [...document.querySelectorAll('#panelSend button, #panelSend a.call, .top button')].filter(e => e.offsetParent !== null).length""")
        check('첫 화면 버튼 수 절반 이하 (기존 27개 → 14개 이하)', vis_btn <= 14, f'{vis_btn}개')
        check('QR 코드·지도 칩은 첫 화면에서 숨김 (도구·QR 탭으로 이동)',
              page.locator('#qrCanvas').is_hidden() and page.locator('#mapChips').is_hidden())
        check('보호자 설정 아이콘 (상단) 표시', page.locator('#btnTopGuardian').is_visible())
        check('위치 권한 안내 카드 — 정상 수신 시 숨김', page.locator('#permCard').is_hidden())

        # ── 1c. 위치 힌트 원터치 칩 (장소 4종 → 건물일 때 층수 7종) ──
        plabels = [page.locator('.pchip').nth(i).inner_text().strip() for i in range(page.locator('.pchip').count())]
        check('장소 칩 4종 — 🏢 건물 · ⛰️ 야외/산 · 🚗 도로 · 🌊 물가',
              plabels == ['🏢 건물', '⛰️ 야외/산', '🚗 도로', '🌊 물가'], ' | '.join(plabels))
        check('층수 칩은 건물 선택 전 숨김', page.locator('#floorChips').is_hidden())
        page.locator('.pchip[data-place="building"]').click()
        time.sleep(0.2)
        check('🏢 건물 선택 → 층수 칩 7종 펼침',
              page.locator('#floorChips').is_visible() and
              [page.locator('.fchip').nth(i).inner_text().strip() for i in range(7)] == ['지하', '1층', '2~5층', '6~10층', '11~20층', '21층↑', '옥상'],
              ' | '.join(page.locator('.fchip').nth(i).inner_text().strip() for i in range(7)))
        page.locator('.fchip[data-floor="3"]').click()
        time.sleep(0.2)
        hint_copy = page.evaluate("() => window.SOSQR.copyText()")
        hint_share = page.evaluate("() => window.SOSQR.shareText()")
        check('층수 6~10층 선택 → 복사·공유 문구에 [위치: 건물 · 6~10층] 자동 포함',
              hint_copy.startswith(DEFAULT_MENT + '\n[위치: 건물 · 6~10층]\n현재 위치(') and
              '\n[위치: 건물 · 6~10층]\n' in hint_share and
              page.evaluate("() => window.SOSQR.getState().place") == 'building' and
              page.evaluate("() => window.SOSQR.getState().floor") == 3,
              hint_copy.replace('\n', ' / '))
        check('고도 없음(null) → 고도 줄 숨김 · 문구에 고도 없음',
              page.locator('#altRow').is_hidden() and '고도' not in hint_copy and '고도' not in hint_share)
        page.locator('.pchip[data-place="building"]').click()
        time.sleep(0.2)
        check('건물 다시 누르면 해제 — 층수 칩도 접힘 · 기본 문구 복귀',
              page.locator('#floorChips').is_hidden() and
              page.evaluate("() => window.SOSQR.getState().place") is None and
              sms_re(DEFAULT_MENT, URL_GOOGLE).match(page.evaluate("() => window.SOSQR.copyText()")) is not None)
        page.locator('.pchip[data-place="outdoor"]').click()
        time.sleep(0.2)
        check('⛰️ 야외/산 선택 → [위치: 야외/산] 포함 · 층수 칩 숨김',
              page.locator('#floorChips').is_hidden() and
              '\n[위치: 야외/산]\n' in page.evaluate("() => window.SOSQR.shareText()") and
              '\n[위치: 야외/산]\n' in page.evaluate("() => window.SOSQR.copyText()"))
        page.locator('.pchip[data-place="outdoor"]').click()
        time.sleep(0.2)
        check('야외/산 다시 누르면 해제', page.evaluate("() => window.SOSQR.getState().place") is None)

        # ── 1d. 🧰 도구·QR 탭 — QR 코드·사진·상황·보호자·도구·예시 100% 보존 ──
        page.locator('#btnOpenQr').click()
        page.wait_for_function("() => !document.getElementById('panelTools').hidden", timeout=3000)
        time.sleep(0.3)
        check('QR 보기 버튼 → 🧰 도구·QR 탭 이동 · 탭 상태 표시',
              page.evaluate("() => window.SOSQR.getState().tab") == 'tools' and
              page.locator('#tabTools').get_attribute('aria-selected') == 'true' and
              page.locator('#tabSend').get_attribute('aria-selected') == 'false')
        check('도구·QR 탭 — 대형 위치 QR 표시',
              'has-qr' in (page.locator('#qrBox').get_attribute('class') or '') and
              page.locator('#qrCanvas').is_visible() and
              '내 위치 QR' in page.locator('.qr-card .sec-head h2').inner_text())
        wait_toast_gone(page)
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-v5-tools.png'))
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-tools.png'))
        check_canvas_qr(page, '구글맵', URL_GOOGLE)
        check('도구·QR 탭 — 사진 합본·상황 10종·보호자·도구·예시 모두 수납',
              all(page.locator(s).count() > 0 for s in ('#btnQuickSend', '#btnPhoto', '#btnAlbum', '#btnCardOnly', '.sit-btn', '#guardianList', '#btnSiren', '#fallbackDetails')) and
              page.locator('.sit-btn').count() == 10)
        show_send(page)
        wait_toast_gone(page)

        # ── 2. 위급 상황 원터치 멘트 10종 (도구·QR 탭) ─────────────
        show_tools(page)
        btns = page.locator('.sit-btn')
        labels = [btns.nth(i).locator('.sit-label').inner_text().strip() for i in range(btns.count())]
        exp_labels = [s[1] for s in SITUATIONS]
        check('상황 버튼 10종 · 2열×5행', btns.count() == 10 and labels == exp_labels, ' | '.join(labels))
        cols = page.evaluate("() => getComputedStyle(document.getElementById('sitGrid')).gridTemplateColumns.split(' ').length")
        check('상황 그리드 2열', cols == 2, str(cols))
        check('초기 상태 — 상황 미선택 · 기본 문구',
              page.locator('#sitState').inner_text().strip() == '기본' and
              page.locator('#sitPreview').inner_text().strip() == f'기본 문구: “{DEFAULT_MENT}”' and
              page.evaluate("() => window.SOSQR.getState().situation") is None)
        copy0 = page.evaluate("() => window.SOSQR.copyText()")
        share0 = page.evaluate("() => window.SOSQR.shareText()")
        check('기본 상태 위치 링크 복사 문구 = 기본 멘트 + 현재 위치',
              sms_re(DEFAULT_MENT, URL_GOOGLE).match(copy0) is not None, copy0.replace('\n', ' / '))
        check('기본 상태 공유 text = 기본 멘트 + 시각·좌표·지도 링크',
              share_re(DEFAULT_MENT, URL_GOOGLE).match(share0) is not None, share0.replace('\n', ' / '))

        # ① 다쳤어요·응급 선택
        page.locator('.sit-btn[data-sit="0"]').click()
        time.sleep(0.2)
        check('상황 선택 — 🩹 다쳤어요·응급 (시그널 레드 강조 · aria-pressed)',
              'is-on' in (page.locator('.sit-btn[data-sit="0"]').get_attribute('class') or '') and
              page.locator('.sit-btn[data-sit="0"]').get_attribute('aria-pressed') == 'true' and
              page.evaluate("() => window.SOSQR.getState().situation") == 0)
        check('선택 멘트 미리보기 · 상태 배지',
              page.locator('#sitPreview').inner_text().strip() == f'선택한 멘트: “{SITUATIONS[0][2]}”' and
              page.locator('#sitState').inner_text().strip() == '선택됨',
              page.locator('#sitPreview').inner_text().strip())
        copy1 = page.evaluate("() => window.SOSQR.copyText()")
        share1 = page.evaluate("() => window.SOSQR.shareText()")
        check('위치 링크 복사 문구 최상단에 선택 멘트',
              sms_re(SITUATIONS[0][2], URL_GOOGLE).match(copy1) is not None, copy1.replace('\n', ' / '))
        check('공유 text 에 선택 멘트·지도 링크 반영',
              share_re(SITUATIONS[0][0] + ' ' + SITUATIONS[0][1] + ' — ' + SITUATIONS[0][2], URL_GOOGLE).match(share1) is not None,
              share1.replace('\n', ' / '))
        page.locator('.sit-btn[data-sit="0"]').scroll_into_view_if_needed()
        time.sleep(0.2)
        bb0 = page.locator('.sit-btn[data-sit="0"]').bounding_box()
        check('선택된 상황 버튼 도구·QR 탭 화면 안에 표시',
              bool(bb0 and 0 <= bb0['y'] and bb0['y'] + bb0['height'] <= 844),
              f"y={bb0 and round(bb0['y'])}..{bb0 and round(bb0['y'] + bb0['height'])}")
        # 첫 화면(긴급 전송 탭)으로 돌아가 119·112·보호자 유지 + v5 첫 화면 스크린샷
        show_send(page)
        wait_toast_gone(page)
        b119b = page.locator('#call119').bounding_box()
        bg2 = page.locator('#callGuardian').bounding_box()
        check('상황 선택 후에도 119·112·보호자 첫 화면 안에 유지',
              bool(b119b and b119b['y'] + b119b['height'] <= 844 and bg2 and bg2['y'] + bg2['height'] <= 844),
              f"119 bottom={b119b and round(b119b['y'] + b119b['height'])}")
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-v5-home.png'))
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-home.png'))
        show_tools(page)

        # 전환 · 재클릭 해제
        page.locator('.sit-btn[data-sit="1"]').click()
        time.sleep(0.2)
        check('상황 전환 — 🚗 교통사고 (이전 선택 자동 해제)',
              page.evaluate("() => window.SOSQR.getState().situation") == 1 and
              page.locator('.sit-btn[data-sit="0"]').get_attribute('aria-pressed') == 'false' and
              page.locator('#sitPreview').inner_text().strip() == f'선택한 멘트: “{SITUATIONS[1][2]}”' and
              page.evaluate("() => window.SOSQR.copyText()").startswith(SITUATIONS[1][2] + '\n'),
              page.locator('#sitPreview').inner_text().strip())
        page.locator('.sit-btn[data-sit="1"]').click()
        time.sleep(0.2)
        check('상황 버튼 재클릭 → 선택 해제 · 기본 문구 복귀',
              page.evaluate("() => window.SOSQR.getState().situation") is None and
              page.locator('#sitPreview').inner_text().strip() == f'기본 문구: “{DEFAULT_MENT}”' and
              page.evaluate("() => window.SOSQR.copyText()").startswith(DEFAULT_MENT + '\n') and
              page.locator('#sitState').inner_text().strip() == '기본')
        # 이후 검증용으로 🩹 다쳤어요·응급 다시 선택
        page.locator('.sit-btn[data-sit="0"]').click()
        time.sleep(0.2)

        # ── 3. 지도 칩 (KO 4종: 구글맵·카카오맵·네이버지도·카카오내비) + QR 재생성 ──
        vis_chips = page.evaluate("() => [...document.querySelectorAll('#mapChips .chip')].filter(c => !c.hidden).map(c => c.textContent.trim())")
        check('지도 칩 4종 (구글맵·카카오맵·네이버지도·카카오내비)',
              vis_chips == ['구글맵', '카카오맵', '네이버지도', '카카오내비'], ' | '.join(vis_chips))
        for key, expected, name in [('kakao', URL_KAKAO, '카카오맵'), ('naver', URL_NAVER, '네이버지도'),
                                    ('kakaoNavi', URL_KAKAO_NAVI, '카카오내비'), ('google', URL_GOOGLE, '구글맵')]:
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
        wait_toast_gone(page)

        # ── 4. 위치가 바뀌면 QR 자동 갱신 (watchPosition) ──────────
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

        # ── 5. 보내기: 🔗 내 위치 링크+멘트(첫 화면) / ⚡ QR 카드 사진(도구·QR 탭) ──
        show_send(page)
        wait_toast_gone(page)
        MENT0 = SITUATIONS[0][0] + ' ' + SITUATIONS[0][1] + ' — ' + SITUATIONS[0][2]
        bl = page.locator('#btnLinkShare').bounding_box()
        check('🔗 내 위치 링크+멘트 보내기 버튼 첫 화면(390×844) 표시',
              page.locator('#btnLinkShare').is_visible() and
              '내 위치 링크+멘트 보내기' in page.locator('#btnLinkShare').inner_text() and
              bool(bl and bl['y'] >= 0 and bl['y'] + bl['height'] <= 844),
              f"link bottom={bl and round(bl['y'] + bl['height'])}")
        show_tools(page)
        bq = page.locator('#btnQuickSend').bounding_box()
        check('⚡ QR 카드 사진 보내기 버튼 — 도구·QR 탭에 표시',
              page.locator('#btnQuickSend').is_visible() and
              'QR 카드 사진 보내기' in page.locator('#btnQuickSend').inner_text() and
              bool(bq and bq['y'] >= 0 and bq['y'] + bq['height'] <= 844),
              f"quick bottom={bq and round(bq['y'] + bq['height'])}")
        show_send(page)

        # (a) navigator.share 미지원(헤드리스) → 🔗 링크+멘트: 클립보드 복사 + 토스트 (파일 없이 텍스트만)
        page.evaluate("() => navigator.clipboard.writeText('')")
        page.locator('#btnLinkShare').click()
        time.sleep(0.35)
        clip_l = page.evaluate("() => navigator.clipboard.readText()")
        toast_l = page.locator('#toast').inner_text().strip()
        check('🔗 위치 링크+멘트 보내기(share 미지원) — 클립보드 복사 + 토스트',
              share_re(MENT0, URL_GOOGLE).match(clip_l) is not None and
              toast_l == '위치 링크와 멘트를 복사했습니다 · 붙여넣어 보내세요' and
              page.locator('#previewModal').is_hidden(),
              (clip_l or toast_l).replace('\n', ' / ')[:120])
        wait_toast_gone(page)

        # (b) navigator.share 미지원(헤드리스) → ⚡ QR 카드 사진: 미리보기 + 위치 링크 복사 + [📋 링크 복사] 버튼
        show_tools(page)
        page.locator('#btnQuickSend').click()
        page.wait_for_function("() => !document.getElementById('previewModal').hidden", timeout=20000)
        page.wait_for_function("() => document.getElementById('previewImg').naturalWidth > 0", timeout=8000)
        time.sleep(0.4)
        info_q = check_composite(page, '빠른 전송 QR 카드', URL_GOOGLE)
        check('빠른 전송 — 좌표 QR 카드 미리보기 안내', '좌표 QR 카드' in info_q['meta'], info_q['meta'])
        clip_q = page.evaluate("() => navigator.clipboard.readText()")
        check('빠른 전송(share 미지원) — 위치 링크 복사 + 미리보기 안내',
              share_re(MENT0, URL_GOOGLE).match(clip_q) is not None,
              (clip_q or '').replace('\n', ' / ')[:120])
        check('미리보기 모달 [📋 링크 복사] 버튼 표시',
              page.locator('#btnPreviewCopy').is_visible() and
              page.locator('#btnPreviewCopy').inner_text().strip() == '📋 링크 복사')
        page.evaluate("() => navigator.clipboard.writeText('')")
        page.locator('#btnPreviewCopy').click()
        time.sleep(0.35)
        clip_pc = page.evaluate("() => navigator.clipboard.readText()")
        check('미리보기 [📋 링크 복사] — 지도 링크+멘트 클립보드 복사 + 토스트',
              share_re(MENT0, URL_GOOGLE).match(clip_pc) is not None and
              page.locator('#toast').inner_text().strip() == '위치 링크와 멘트를 복사했습니다 · 붙여넣어 보내세요',
              (clip_pc or '').replace('\n', ' / ')[:120])
        wait_toast_gone(page)
        page.locator('#previewModal .btn-ghost.wide').click()
        page.wait_for_function("() => document.getElementById('previewModal').hidden", timeout=3000)

        # (c) navigator.share 지원 → 🔗 링크+멘트: files 없이 text만 전달 (카톡에서도 링크 그대로)
        show_send(page)
        stub_share(page)
        page.evaluate("() => { window.__shareCalls = []; }")
        page.locator('#btnLinkShare').click()
        time.sleep(0.45)
        calls = page.evaluate("() => window.__shareCalls")
        l_ok = (len(calls) == 1 and calls[0]['files'] == [] and
                share_re(MENT0, URL_GOOGLE).match(calls[0]['text']) is not None and
                calls[0]['title'] == '위급 위치 기록')
        check('🔗 위치 링크+멘트 보내기 — navigator.share(files 없이 text만)',
              l_ok, json.dumps(calls[:1], ensure_ascii=False)[:230])
        check('🔗 링크+멘트 공유 성공 토스트', page.locator('#toast').inner_text().strip() == '위치 링크와 상황 멘트를 보냈습니다',
              page.locator('#toast').inner_text().strip())
        check('🔗 링크+멘트 공유 시 미리보기 모달 안 뜸', page.locator('#previewModal').is_hidden())
        wait_toast_gone(page)

        # (d) navigator.share 지원 → ⚡ QR 카드 사진: files+text + 공유 직전 클립보드 자동 복사
        show_tools(page)
        page.evaluate("() => { window.__shareCalls = []; navigator.clipboard.writeText(''); }")
        page.locator('#btnQuickSend').click()
        try:
            page.wait_for_function("() => window.__shareCalls && window.__shareCalls.length >= 1", timeout=8000)
        except Exception:
            pass
        time.sleep(0.4)
        calls = page.evaluate("() => window.__shareCalls")
        clip_qs = page.evaluate("() => navigator.clipboard.readText()")
        q_ok = (len(calls) >= 1 and calls[0]['files'] and
                re.match(r'^sos_qr_\d{8}_\d{6}\.png$', calls[0]['files'][0]['name']) and
                calls[0]['files'][0]['type'] == 'image/png' and calls[0]['files'][0]['size'] > 50000 and
                share_re(MENT0, URL_GOOGLE).match(calls[0]['text']) is not None)
        check('⚡ QR 카드 사진 보내기 — navigator.share(files+상황 멘트·지도 링크)',
              q_ok, json.dumps(calls[:1], ensure_ascii=False)[:230])
        check('사진 공유 직전 지도 링크+멘트 클립보드 자동 복사',
              share_re(MENT0, URL_GOOGLE).match(clip_qs) is not None,
              (clip_qs or '').replace('\n', ' / ')[:120])
        check('사진 공유 성공 토스트 — "지도 링크가 복사됐어요! 카톡에 붙여넣기 해 주세요"',
              page.locator('#toast').inner_text().strip() == '지도 링크가 복사됐어요! 카톡에 붙여넣기 해 주세요',
              page.locator('#toast').inner_text().strip())
        check('빠른 전송(share 성공) 시 미리보기 모달 안 뜸', page.locator('#previewModal').is_hidden())

        # ── 6. 현장 사진 + 위치 QR 합본 ────────────────────────────
        wait_toast_gone(page)
        page.set_input_files('#fileCamera', sample)
        page.wait_for_function("() => !document.getElementById('previewModal').hidden", timeout=20000)
        page.wait_for_function("() => document.getElementById('previewImg').naturalWidth > 0", timeout=8000)
        time.sleep(0.5)
        info = check_composite(page, '현장 사진 합본', URL_GOOGLE)
        check('합본 미리보기 안내', '1080×1440' in info['meta'] and '현장 사진 + 위치 QR 합본' in info['meta'], info['meta'])
        tip = page.locator('#previewTip').inner_text().strip()
        check('미리보기 QR·공유 링크 팁 한 줄',
              page.locator('#previewTip').is_visible() and
              '카톡·갤러리에서 QR을 길게 누르면 바로 지도가 열려요. 사진을 공유하면 지도 링크가 함께 복사돼요.' == tip, tip)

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

        # 공유하기 → navigator.share 에 PNG File + 상황 멘트·지도 링크 text 전달 + 공유 직전 클립보드 자동 복사
        page.evaluate("() => { window.__shareCalls = []; navigator.clipboard.writeText(''); }")
        page.locator('#btnShare').click()
        time.sleep(0.45)
        calls = page.evaluate("() => window.__shareCalls")
        s_ok = (len(calls) >= 1 and calls[0]['files'] and calls[0]['files'][0]['name'] == info['filename'] and
                calls[0]['files'][0]['type'] == 'image/png' and calls[0]['files'][0]['size'] > 50000 and
                share_re(SITUATIONS[0][0] + ' ' + SITUATIONS[0][1] + ' — ' + SITUATIONS[0][2], URL_GOOGLE).match(calls[0]['text']) is not None)
        check('공유하기 — PNG 파일 + 상황 멘트·클릭 지도 링크 text 동시 전달', s_ok,
              json.dumps(calls[:1], ensure_ascii=False)[:260])
        clip_sh = page.evaluate("() => navigator.clipboard.readText()")
        check('공유하기 — 지도 링크+멘트 클립보드 자동 복사 (카톡이 text를 버려도 붙여넣기 가능)',
              share_re(SITUATIONS[0][0] + ' ' + SITUATIONS[0][1] + ' — ' + SITUATIONS[0][2], URL_GOOGLE).match(clip_sh) is not None,
              (clip_sh or '').replace('\n', ' / ')[:120])
        check('공유하기 성공 토스트 — "지도 링크가 복사됐어요! 카톡에 붙여넣기 해 주세요"',
              page.locator('#toast').inner_text().strip() == '지도 링크가 복사됐어요! 카톡에 붙여넣기 해 주세요',
              page.locator('#toast').inner_text().strip())

        page.locator('#previewModal .btn-ghost.wide').click()
        page.wait_for_function("() => document.getElementById('previewModal').hidden", timeout=3000)
        check('미리보기 모달 닫기', page.locator('#previewModal').is_hidden())

        # ── 7. 좌표 QR 카드만 + 카카오맵 한글 URL QR 디코딩 ────────
        show_tools(page)
        page.locator('.map-chips .chip[data-map="kakao"]').click()
        page.wait_for_function(
            f"() => document.getElementById('urlText').getAttribute('data-url') === {json.dumps(URL_KAKAO)}", timeout=4000)
        wait_toast_gone(page)
        page.locator('#btnCardOnly').click()
        page.wait_for_function("() => !document.getElementById('previewModal').hidden", timeout=20000)
        page.wait_for_function("() => document.getElementById('previewImg').naturalWidth > 0", timeout=8000)
        time.sleep(0.4)
        info2 = check_composite(page, '좌표 QR 카드(카카오맵)', URL_KAKAO)
        check('좌표 QR 카드 미리보기 안내', '1080×1440' in info2['meta'] and '좌표 QR 카드' in info2['meta'], info2['meta'])
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-card-only.png'))
        page.locator('#previewModal .btn-ghost.wide').click()
        page.wait_for_function("() => document.getElementById('previewModal').hidden", timeout=3000)
        page.locator('.map-chips .chip[data-map="google"]').click()
        page.wait_for_function(
            f"() => document.getElementById('urlText').getAttribute('data-url') === {json.dumps(URL_GOOGLE)}", timeout=4000)
        wait_toast_gone(page)

        # ── 8. 보호자 비상 SMS (최대 3명 · localStorage · 상황 멘트) ─
        check('보호자 초기 상태 0/3', page.locator('#guardianCount').inner_text().strip() == '0/3',
              page.locator('#guardianCount').inner_text().strip())
        # 보호자 없을 때 첫 화면 「보호자」 원터치 버튼 → 보호자 등록 모달
        show_send(page)
        page.locator('#callGuardian').click()
        page.wait_for_function("() => !document.getElementById('guardianModal').hidden", timeout=3000)
        check('보호자 없을 때 첫 화면 「보호자」 버튼 → 보호자 등록 모달',
              page.locator('#guardianModal').is_visible() and
              page.locator('#callGuardian').inner_text().strip().endswith('보호자'))
        page.locator('#guardianModal .x').click()
        page.wait_for_function("() => document.getElementById('guardianModal').hidden", timeout=3000)
        show_tools(page)
        page.locator('#btnEditGuardians').click()
        page.wait_for_function("() => !document.getElementById('guardianModal').hidden", timeout=3000)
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
        check('첫 화면 「보호자」 버튼 — 보호자 저장 후 첫 보호자 SMS 링크 연결',
              'has-guardian' in (page.locator('#callGuardian').get_attribute('class') or '') and
              (page.locator('#callGuardian').get_attribute('href') or '').startswith('sms:01012345678?body='),
              (page.locator('#callGuardian').get_attribute('href') or '')[:40])
        href0, body0 = guardian_href_body(page, 0)
        check('보호자 SMS — 본문 최상단 선택 멘트 + 위치·시각',
              href0.startswith('sms:01012345678?body=') and sms_re(SITUATIONS[0][2], URL_GOOGLE).match(body0) is not None,
              body0.replace('\n', ' / '))
        href1, _ = guardian_href_body(page, 1)
        check('보호자별 전화번호 매칭', href1.startswith('sms:01098765432?body='), href1[:40])
        stored = page.evaluate("() => localStorage.getItem('sosqr_guardians_v1')")
        check('보호자 연락처 localStorage 저장', stored is not None and '아내' in stored and stored.count('phone') == 3,
              (stored or '')[:80])

        # 상황 전환·해제가 보호자 SMS 본문에 즉시 반영되는지
        page.evaluate("window.scrollTo(0, 0)")
        page.locator('.sit-btn[data-sit="2"]').click()
        time.sleep(0.25)
        _, body2 = guardian_href_body(page, 0)
        check('상황 전환 → 보호자 SMS 본문 즉시 반영 (등산 조난)',
              sms_re(SITUATIONS[2][2], URL_GOOGLE).match(body2) is not None, body2.replace('\n', ' / ')[:70])
        page.locator('.sit-btn[data-sit="0"]').click()
        time.sleep(0.25)
        _, body0b = guardian_href_body(page, 0)
        check('상황 전환 → 🩹 다쳤어요·응급 본문 복귀', sms_re(SITUATIONS[0][2], URL_GOOGLE).match(body0b) is not None)
        page.locator('.sit-btn[data-sit="0"]').click()  # 해제
        time.sleep(0.25)
        _, bodyd = guardian_href_body(page, 0)
        check('상황 해제 → 보호자 SMS 기본 문구', sms_re(DEFAULT_MENT, URL_GOOGLE).match(bodyd) is not None,
              bodyd.replace('\n', ' / ')[:70])
        page.locator('.sit-btn[data-sit="0"]').click()  # 다시 선택
        time.sleep(0.25)

        # 스크롤 스크린샷 (상황 10종 선택 상태 · 보호자/도구)
        wait_toast_gone(page)
        page.locator('.situations').scroll_into_view_if_needed()
        time.sleep(0.3)
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-situations.png'))
        page.locator('.guardian').scroll_into_view_if_needed()
        time.sleep(0.3)
        page.screenshot(path=os.path.join(SHOTDIR, 'sosqr-guardian-tools.png'))
        page.evaluate("window.scrollTo(0, 0)")
        time.sleep(0.25)

        # ── 9. 위치 링크 복사 (첫 화면 📋 링크 복사 · 상황 멘트 + 위치 링크 + 시각) ──
        show_send(page)
        page.locator('#btnCopyLink').click()
        time.sleep(0.4)
        clip = ''
        try:
            clip = page.evaluate("() => navigator.clipboard.readText()") or ''
        except Exception:
            clip = ''
        toast_txt = page.locator('#toast').inner_text().strip()
        check('위치 링크 복사 — 선택 멘트 + 위치 링크 + 시각',
              sms_re(SITUATIONS[0][2], URL_GOOGLE).match(clip) is not None,
              (clip or toast_txt).replace('\n', ' / ')[:110])
        check('위치 링크 복사 토스트', toast_txt == '상황 문구와 위치 링크가 복사되었습니다', toast_txt)
        wait_toast_gone(page)

        # ── 10. 보조 신호 도구 (기본 OFF · 토글) ────────────────────
        show_tools(page)
        page.locator('.tools').scroll_into_view_if_needed()
        time.sleep(0.2)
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

        # ── 11. 예시 체험 · 직접 입력 · GPS 다시 찾기 ───────────────
        show_tools(page)
        page.locator('#fallbackDetails summary').click()
        time.sleep(0.2)
        check('예시/직접 입력 펼침', page.evaluate("() => document.getElementById('fallbackDetails').open"))
        page.locator('.ex-btn[data-name="광주 수완지구"]').click()
        time.sleep(0.3)
        check('예시 체험 — 광주 수완지구 좌표', page.locator('#coordText').inner_text().strip() == f'{LAT_S}, {LNG_S}',
              page.locator('#coordText').inner_text().strip())
        check('예시 위치 표시 (실제 위치 아님)', '예시 위치' in page.locator('#statusText').inner_text() and
              '실제 위치 아님' in page.locator('#statusText').inner_text(), page.locator('#statusText').inner_text().strip())
        check_canvas_qr(page, '예시 위치(수완지구)', f'https://maps.google.com/?q={LAT_S},{LNG_S}')
        show_send(page)
        check('GPS 다시 찾기(↻) 버튼 첫 화면 표시', page.locator('#btnGpsRetry').is_visible())
        show_tools(page)

        if not page.evaluate("() => document.getElementById('fallbackDetails').open"):
            page.locator('#fallbackDetails summary').click()
        page.locator('.ex-btn[data-name="서울역"]').click()
        time.sleep(0.3)
        seoul_url = 'https://maps.google.com/?q=37.554700,126.970700'
        check('예시 체험 — 서울역 좌표', page.locator('#coordText').inner_text().strip() == '37.554700, 126.970700',
              page.locator('#coordText').inner_text().strip())
        check_canvas_qr(page, '예시 위치(서울역)', seoul_url)

        if not page.evaluate("() => document.getElementById('fallbackDetails').open"):
            page.locator('#fallbackDetails summary').click()
        page.fill('#inLat', '37.5665')
        page.fill('#inLng', '126.9780')
        page.locator('#btnManual').click()
        time.sleep(0.3)
        check('직접 좌표 입력 적용', page.locator('#coordText').inner_text().strip() == '37.566500, 126.978000' and
              page.locator('#statusText').inner_text().strip() == '직접 입력한 위치',
              page.locator('#coordText').inner_text().strip() + ' / ' + page.locator('#statusText').inner_text().strip())
        check_canvas_qr(page, '직접 입력', 'https://maps.google.com/?q=37.566500,126.978000')

        if not page.evaluate("() => document.getElementById('fallbackDetails').open"):
            page.locator('#fallbackDetails summary').click()
        page.fill('#inLat', '35.1796, 129.0756')
        page.fill('#inLng', '')
        page.locator('#btnManual').click()
        time.sleep(0.3)
        check('좌표 붙여넣기 한 번에 적용', page.locator('#coordText').inner_text().strip() == '35.179600, 129.075600',
              page.locator('#coordText').inner_text().strip())

        if not page.evaluate("() => document.getElementById('fallbackDetails').open"):
            page.locator('#fallbackDetails summary').click()
        page.fill('#inLat', '999')
        page.fill('#inLng', '126')
        page.locator('#btnManual').click()
        time.sleep(0.25)
        check('잘못된 좌표 거부', page.locator('#coordText').inner_text().strip() == '35.179600, 129.075600' and
              '위도' in page.locator('#toast').inner_text(),
              page.locator('#toast').inner_text().strip())

        show_send(page)
        page.locator('#btnGpsRetry').click()
        page.wait_for_function(
            "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=8000)
        time.sleep(0.3)
        check('GPS 다시 찾기 → 실시간 GPS 복귀', page.locator('#statusText').inner_text().strip() == '실시간 GPS 수신 중',
              page.locator('#statusText').inner_text().strip())

        # ── 12. PWA · 문구 검사 · 금지 문구 ────────────────────────
        manifest = page.evaluate("""async () => {
          try { const r = await fetch('./manifest.json'); const j = await r.json(); return {ok: r.ok, j}; }
          catch (e) { return {ok: false, err: String(e)}; }
        }""")
        mj = manifest.get('j') or {}
        check('manifest.json (「위급시 내위치 링크」 · icons 4종 · standalone)',
              manifest.get('ok') and '위급시 내위치 링크' in (mj.get('name') or '') and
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
        banned_ko, banned_en = '피' + '클', 'Pick' + 'le'
        check('금지 문구 0', (banned_ko not in all_src) and (banned_en not in all_src) and
              (banned_ko not in visible) and (banned_en not in visible))
        paid_hits = [w for w in ['구독', '결제', '유료', '프리미엄', '멤버십', '₩'] if w in all_src or w in visible]
        if re.search(r'\\bPRO\\b', all_src + ' ' + visible):
            paid_hits.append('PRO')
        check('유료·구독·결제 UI 0 (전 기능 무료)', len(paid_hits) == 0, ','.join(paid_hits))
        ext_assets = page.evaluate("""() => {
          const bad = [];
          for (const el of document.querySelectorAll('script[src], link[href], img[src]')) {
            const u = el.getAttribute('src') || el.getAttribute('href') || '';
            if (/^https?:/i.test(u)) bad.push(u);
          }
          return bad;
        }""")
        check('외부 이미지/스크립트 API 0 (vendor 로컬 번들)', len(ext_assets) == 0 and
              page.evaluate("() => !!document.querySelector('script[src=\"./vendor/qrcode.js\"]')"), str(ext_assets))
        sw_src = page.evaluate("""async () => { try { return await (await fetch('./sw.js', {cache:'no-store'})).text(); } catch (e) { return ''; } }""")
        html_src = src_text.get('./index.html', '')
        check('캐시 버전 갱신 (sosqr-shell-v5 · app.js?v=5 · app.css?v=5)',
              'sosqr-shell-v5' in sw_src and 'js/app.js?v=5' in sw_src and 'css/app.css?v=5' in sw_src and
              'js/app.js?v=5' in html_src and 'css/app.css?v=5' in html_src,
              f"sw_v5={'sosqr-shell-v5' in sw_src} html_v5={html_src.count('?v=5')}")

        # ── 콘솔 오류 0 · pageerror 0 · HTTP 4xx/5xx 0 ─────────────
        check('콘솔 오류 0', len(console_errors) == 0, ' | '.join(console_errors[:3]))
        check('pageerror 0', len(pageerrors) == 0, ' | '.join(pageerrors[:3]))
        check('HTTP 4xx/5xx 0', len(bad_http) == 0, str(bad_http[:5]))

        # ── 13. 오프라인 PWA (별도 확인) ────────────────────────────
        try:
            page.reload(wait_until='load')
            page.wait_for_function(
                "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=12000)
            time.sleep(0.8)
            check('재방문 시 첫 실행 안내 다시 안 뜸', page.locator('#introModal').is_hidden())
            ctrl = page.evaluate("() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)")
            check('서비스 워커가 페이지 제어', bool(ctrl))
            ctx.set_offline(True)
            page.reload(wait_until='load', timeout=12000)
            page.wait_for_function("() => document.title.includes('위급시 내위치 링크')", timeout=8000)
            page.wait_for_function(
                "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=8000)
            off_url = page.locator('#urlText').get_attribute('data-url')
            check('오프라인 새로고침 후에도 앱 열림 · QR 생성', off_url == URL_GOOGLE, off_url)
            ctx.set_offline(False)
            # 보호자 연락처 새로고침 후 유지
            page.reload(wait_until='load')
            page.wait_for_function(
                "() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=10000)
            check('새로고침 후 보호자 3명 유지 (localStorage)', page.locator('.guardian-btn').count() == 3 and
                  page.locator('#guardianCount').inner_text().strip() == '3/3')
        except Exception as e:
            try: ctx.set_offline(False)
            except Exception: pass
            check('오프라인 새로고침 후에도 앱 열림 · QR 생성', False, f'예외: {e}')

        ctx.close()

        # ── 14. 새 컨텍스트 ①: 첫 실행 안내에서 「저장하고 시작」 ────
        try:
            ctx2 = browser.new_context(
                viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                geolocation={'latitude': LAT, 'longitude': LNG, 'accuracy': ACC},
                permissions=['geolocation'], locale='ko-KR')
            p2 = ctx2.new_page()
            e2 = []
            p2.on('pageerror', lambda e: e2.append(str(e)))
            p2.goto(URL, wait_until='load')
            p2.wait_for_function("() => !document.getElementById('introModal').hidden", timeout=6000)
            p2.locator('#btnIntroSave').click()
            time.sleep(0.2)
            check('첫 실행 안내 — 이름 없이 저장 거부', not p2.locator('#introModal').is_hidden())
            p2.fill('#introName', '엄마')
            p2.fill('#introPhone', '010-5555-6666')
            p2.locator('#btnIntroSave').click()
            time.sleep(0.3)
            check('첫 실행 안내 「저장하고 시작」 → 보호자 저장 · 안내 닫힘',
                  p2.locator('#introModal').is_hidden() and p2.locator('.guardian-btn').count() == 1 and
                  p2.locator('#guardianCount').inner_text().strip() == '1/3' and
                  p2.evaluate("() => localStorage.getItem('sosqr_setup_done_v1')") == '1' and len(e2) == 0,
                  'count=' + p2.locator('#guardianCount').inner_text().strip())
            ctx2.close()
        except Exception as e:
            check('첫 실행 안내 「저장하고 시작」', False, f'예외: {e}')
            try: ctx2.close()
            except Exception: pass

        # ── 15. 새 컨텍스트 ②: 위치 권한 거부 → 상단 빨간 안내 카드 ─
        try:
            ctx3 = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
            p3 = ctx3.new_page()
            e3 = []
            p3.on('pageerror', lambda e: e3.append(str(e)))
            p3.goto(URL, wait_until='load')
            p3.wait_for_function("() => !document.getElementById('introModal').hidden", timeout=6000)
            p3.locator('#btnIntroSkip').click()
            p3.wait_for_function("() => !document.getElementById('permCard').hidden", timeout=8000)
            time.sleep(0.4)
            perm_txt = ' '.join(p3.locator('#permCard').inner_text().split())
            check('권한 거부 시 상단 빨간 안내 카드 즉시 표시',
                  '위급 시 내 위치를 보내려면 위치 권한을 허용해 주세요' in perm_txt and
                  '위치 다시 요청' in perm_txt and
                  p3.locator('#permCard').is_visible() and
                  'err' in (p3.locator('#statusPill').get_attribute('class') or ''),
                  perm_txt[:110])
            p3.screenshot(path=os.path.join(SHOTDIR, 'sosqr-perm-card.png'))
            p3.locator('#btnPermRetry').click()
            time.sleep(0.9)
            check('「위치 다시 요청」 버튼 동작 (재요청 후에도 거부면 카드 유지)',
                  p3.locator('#permCard').is_visible())
            # 예시 체험으로 바로 사용 가능 (권한 거부 시 상세 영역이 이미 페여 있음)
            if not p3.evaluate("() => document.getElementById('fallbackDetails').open"):
                p3.locator('#fallbackDetails summary').click()
            p3.locator('.ex-btn[data-ex="seoul"]').click()
            time.sleep(0.3)
            check('권한 거부 상태에서도 예시 체험으로 QR 즉시 사용',
                  p3.locator('#coordText').inner_text().strip() == '37.554700, 126.970700' and
                  'has-qr' in (p3.locator('#qrBox').get_attribute('class') or '') and
                  p3.locator('#call119').get_attribute('href') == 'tel:119' and len(e3) == 0,
                  p3.locator('#coordText').inner_text().strip())
            ctx3.close()
        except Exception as e:
            check('위치 권한 거부 안내 카드', False, f'예외: {e}')
            try: ctx3.close()
            except Exception: pass

        # ── 16. EN 모드 (navigator.language=en-US) — 긴급번호 911 · 잔존 한글 0 · 카드 ──
        try:
            ctx4 = browser.new_context(
                viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                geolocation={'latitude': LAT, 'longitude': LNG, 'accuracy': ACC},
                permissions=['geolocation', 'clipboard-read', 'clipboard-write'], locale='en-US')
            p4 = ctx4.new_page()
            e4 = []
            p4.on('pageerror', lambda e: e4.append(str(e)))
            p4.goto(URL, wait_until='load')
            p4.wait_for_function("() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=15000)
            p4.wait_for_function("() => !document.getElementById('introModal').hidden", timeout=6000)
            check('EN 첫 실행 안내 — 영어로 표시',
                  'Who should we contact in an emergency?' in p4.locator('#introTitle').inner_text(),
                  p4.locator('#introTitle').inner_text())
            p4.locator('#btnIntroSkip').click()
            p4.wait_for_function("() => document.getElementById('introModal').hidden", timeout=3000)
            wait_toast_gone(p4)
            check('EN 언어 자동 감지 (navigator.language) · 토글 버튼 EN',
                  p4.evaluate("() => window.SOSQR.getLang()") == 'en' and
                  p4.evaluate("() => document.documentElement.lang") == 'en' and
                  p4.locator('#btnLang').inner_text().strip() == 'EN')
            check('EN 안전 고지 — call 911 first',
                  'call 911 directly first' in p4.locator('#safetyText').inner_text(),
                  p4.locator('#safetyText').inner_text().strip())
            check('EN 앱 이름 — SOS My Location Link',
                  p4.locator('.brand h1').inner_text().strip() == 'SOS My Location Link' and
                  'SOS My Location Link' in p4.title(),
                  p4.locator('.brand h1').inner_text().strip() + ' / ' + p4.title())
            en_txt = p4.locator('#safetyText').inner_text()
            check('EN 긴급 전화 — 911 단일 초대형 버튼 (tel:911 · Police 숨김) + Guardian',
                  p4.locator('#call119').get_attribute('href') == 'tel:911' and
                  '911' in p4.locator('#call119').inner_text() and 'Emergency' in p4.locator('#call119').inner_text() and
                  p4.locator('#call112').is_hidden() and
                  'single' in (p4.locator('#calls').get_attribute('class') or '') and
                  'Guardian' in p4.locator('#callGuardian').inner_text(),
                  p4.locator('#call119').inner_text().replace('\n', ' / ') + ' | ' + p4.locator('#callGuardian').inner_text().replace('\n', ' / '))
            en_chips = p4.evaluate("() => [...document.querySelectorAll('#mapChips .chip')].filter(c => !c.hidden).map(c => c.textContent.trim())")
            check('EN 지도 칩 — 구글맵만 (기본)',
                  en_chips == ['Google Maps'] and p4.locator('#mapNameText').inner_text().strip() == 'Google Maps',
                  str(en_chips))
            check_canvas_qr(p4, 'EN 구글맵', URL_GOOGLE)
            en_link = p4.locator('#btnLinkShare').inner_text()
            en_quick = p4.locator('#btnQuickSend').inner_text()
            check('EN 보내기 버튼 — 영어 라벨 (Send my location link + message / Send QR card photo)',
                  'Send my location link + message' in en_link and 'Send QR card photo' in en_quick,
                  (en_link + ' | ' + en_quick).replace('\n', ' / ')[:110])
            # EN 위치 힌트 칩 — 영어 라벨 · [Place: Building · 6–10F] · 잔존 한글 0
            show_send(p4)
            p4.locator('.pchip[data-place="building"]').click()
            time.sleep(0.2)
            en_places = [p4.locator('.pchip').nth(i).inner_text().strip() for i in range(4)]
            en_floors = [p4.locator('.fchip').nth(i).inner_text().strip() for i in range(7)]
            check('EN 장소·층수 칩 — 영어 라벨 (한글 0)',
                  en_places == ['🏢 Building', '⛰️ Outdoors', '🚗 Road', '🌊 Water'] and
                  en_floors == ['Basement', '1F', '2–5F', '6–10F', '11–20F', '21F+', 'Rooftop'] and
                  not re.findall(r'[\uac00-\ud7a3]', ''.join(en_places + en_floors)),
                  ' | '.join(en_places + en_floors))
            p4.locator('.fchip[data-floor="3"]').click()
            time.sleep(0.2)
            check('EN 위치 힌트 문구 — [Place: Building · 6–10F]',
                  '\n[Place: Building · 6–10F]\n' in p4.evaluate("() => window.SOSQR.shareText()") and
                  '\n[Place: Building · 6–10F]\n' in p4.evaluate("() => window.SOSQR.copyText()"))
            p4.locator('.pchip[data-place="building"]').click()
            time.sleep(0.2)
            check('EN 위치 힌트 해제', p4.evaluate("() => window.SOSQR.getState().place") is None)
            en_labels = [p4.locator('.sit-btn').nth(i).locator('.sit-label').inner_text().strip() for i in range(10)]
            check('EN 위급 상황 10종 — 영어 라벨', len(en_labels) == 10 and en_labels[0] == 'Injured · Emergency',
                  en_labels[0] + ' / ' + en_labels[9])
            show_tools(p4)
            p4.locator('.sit-btn[data-sit="0"]').click()
            time.sleep(0.25)
            en_ment = "I'm badly injured! I can barely move. Please send help quickly."
            en_copy = p4.evaluate("() => window.SOSQR.copyText()")
            en_share = p4.evaluate("() => window.SOSQR.shareText()")
            en_share_re = re.compile(r'^🚨 Emergency location record\n' + re.escape('🩹 Injured · Emergency — ' + en_ment) +
                                     r'\nTime: \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\nCoordinates: 35\.190500, 126\.824000 \(±15m\)\nOpen map: ' +
                                     re.escape(URL_GOOGLE) + r'$')
            en_copy_re = re.compile(r'^' + re.escape(en_ment) + r'\nLocation\(±15m\): ' + re.escape(URL_GOOGLE) +
                                    r' / Time: \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$')
            check('EN 위치 링크 복사 문구 — 영어 상황 멘트', en_copy_re.match(en_copy) is not None, en_copy.replace('\n', ' / ')[:110])
            check('EN 공유 text — 영어 멘트·좌표·지도 링크', en_share_re.match(en_share) is not None, en_share.replace('\n', ' / ')[:130])
            wait_toast_gone(p4)
            show_send(p4)
            p4.evaluate("() => navigator.clipboard.writeText('')")
            p4.locator('#btnLinkShare').click()
            time.sleep(0.35)
            en_clip = p4.evaluate("() => navigator.clipboard.readText()")
            en_toast = p4.locator('#toast').inner_text().strip()
            check('EN 🔗 위치 링크+멘트 보내기(share 미지원) — 영어 토스트 + 클립보드 복사',
                  en_toast == 'Location link and message copied · paste to send' and
                  en_share_re.match(en_clip) is not None, en_toast + ' / ' + (en_clip or '').replace('\n', ' / ')[:80])
            wait_toast_gone(p4)
            hangul4 = ui_hangul(p4)
            check('EN 모드 잔존 한글 0자 (두 탭 + 속성 전체)', len(hangul4) == 0, ''.join(hangul4[:20]))
            show_send(p4)
            p4.screenshot(path=os.path.join(SHOTDIR, 'sosqr-en.png'))
            p4.screenshot(path=os.path.join(SHOTDIR, 'sosqr-v5-en.png'))
            # EN 현장 사진 합본 (배너 영어)
            p4.set_input_files('#fileCamera', sample)
            p4.wait_for_function("() => !document.getElementById('previewModal').hidden", timeout=20000)
            p4.wait_for_function("() => document.getElementById('previewImg').naturalWidth > 0", timeout=8000)
            time.sleep(0.4)
            info_en = check_composite(p4, 'EN 현장 사진 합본', URL_GOOGLE)
            check('EN 합본 안내 — 영어', info_en['meta'] == '1080×1440 PNG · Scene photo + location QR', info_en['meta'])
            check('EN 미리보기 모달 [📋 Copy link] 버튼', p4.locator('#btnPreviewCopy').is_visible() and
                  p4.locator('#btnPreviewCopy').inner_text().strip() == '📋 Copy link',
                  p4.locator('#btnPreviewCopy').inner_text().strip())
            modal_en = p4.locator('#previewModal').inner_text()
            hangul_en_m = re.findall(r'[\uac00-\ud7a3]', modal_en)
            check('EN 미리보기 모달 잔존 한글 0자', len(hangul_en_m) == 0, ''.join(hangul_en_m[:20]))
            p4.screenshot(path=os.path.join(SHOTDIR, 'sosqr-en-card.png'))
            p4.locator('#previewModal .btn-ghost.wide').click()
            p4.wait_for_function("() => document.getElementById('previewModal').hidden", timeout=3000)
            # 언어 순환 버튼 EN → JA → KO → EN
            p4.locator('#btnLang').click()
            time.sleep(0.3)
            check('언어 순환 버튼 EN → JA (저장)', p4.evaluate("() => window.SOSQR.getLang()") == 'ja' and
                  p4.evaluate("() => document.documentElement.lang") == 'ja' and
                  p4.evaluate("() => localStorage.getItem('sosqr_lang_v1')") == 'ja' and
                  p4.locator('#call112').get_attribute('href') == 'tel:110', p4.locator('#call112').get_attribute('href'))
            p4.locator('#btnLang').click()
            time.sleep(0.3)
            check('언어 순환 버튼 JA → KO', p4.evaluate("() => window.SOSQR.getLang()") == 'ko' and
                  p4.locator('#call119').get_attribute('href') == 'tel:119' and
                  p4.locator('#call112').get_attribute('href') == 'tel:112' and
                  p4.evaluate("() => localStorage.getItem('sosqr_lang_v1')") == 'ko')
            p4.locator('#btnLang').click()
            time.sleep(0.3)
            check('언어 순환 버튼 KO → EN', p4.evaluate("() => window.SOSQR.getLang()") == 'en' and
                  p4.locator('#call119').get_attribute('href') == 'tel:911')
            # URL ?lang= 우선순위 (localStorage=en 이어도 ?lang=ja)
            p4.goto(URL + '?lang=ja', wait_until='load')
            p4.wait_for_function("() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=15000)
            time.sleep(0.3)
            check('?lang=ja 우선순위 (localStorage=en 무시)', p4.evaluate("() => window.SOSQR.getLang()") == 'ja')
            p4.goto(URL, wait_until='load')
            p4.wait_for_function("() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=15000)
            time.sleep(0.3)
            check('파라미터 없이 재방문 → localStorage 언어 복귀(EN)', p4.evaluate("() => window.SOSQR.getLang()") == 'en')
            check('EN 세션 오류 0', len(e4) == 0, ' | '.join(e4[:2]))
            ctx4.close()
        except Exception as e:
            check('EN 모드 검증', False, f'예외: {e}')
            try: ctx4.close()
            except Exception: pass

        # ── 17. JA 모드 (navigator.language=ja-JP) — 119・110 · 잔존 한글 0 · 카드 ──
        try:
            ctx5 = browser.new_context(
                viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                geolocation={'latitude': LAT, 'longitude': LNG, 'accuracy': ACC},
                permissions=['geolocation', 'clipboard-read', 'clipboard-write'], locale='ja-JP')
            p5 = ctx5.new_page()
            e5 = []
            p5.on('pageerror', lambda e: e5.append(str(e)))
            p5.goto(URL, wait_until='load')
            p5.wait_for_function("() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=15000)
            p5.wait_for_function("() => !document.getElementById('introModal').hidden", timeout=6000)
            check('JA 첫 실행 안내 — 일본어로 표시',
                  '緊急時、誰に送りますか？' in p5.locator('#introTitle').inner_text(),
                  p5.locator('#introTitle').inner_text())
            p5.locator('#btnIntroSkip').click()
            p5.wait_for_function("() => document.getElementById('introModal').hidden", timeout=3000)
            wait_toast_gone(p5)
            check('JA 언어 자동 감지 (navigator.language) · 토글 버튼 JA',
                  p5.evaluate("() => window.SOSQR.getLang()") == 'ja' and
                  p5.evaluate("() => document.documentElement.lang") == 'ja' and
                  p5.locator('#btnLang').inner_text().strip() == 'JA')
            check('JA 안전 고지 — 119・110',
                  '119・110への直接通報' in p5.locator('#safetyText').inner_text(),
                  p5.locator('#safetyText').inner_text().strip())
            check('JA 앱 이름 — 緊急・現在地リンク',
                  p5.locator('.brand h1').inner_text().strip() == '緊急・現在地リンク' and
                  '緊急・現在地リンク' in p5.title(),
                  p5.locator('.brand h1').inner_text().strip() + ' / ' + p5.title())
            check('JA 긴급 전화 — 119 救急・消防(tel:119) · 110 警察(tel:110) · 保護者',
                  p5.locator('#call119').get_attribute('href') == 'tel:119' and
                  p5.locator('#call119Lb').inner_text().strip() == '🚑 救急・消防' and
                  p5.locator('#call112').get_attribute('href') == 'tel:110' and
                  p5.locator('#call112Num').inner_text().strip() == '110' and
                  p5.locator('#call112Lb').inner_text().strip() == '🚓 警察' and
                  '保護者' in p5.locator('#callGuardian').inner_text(),
                  p5.locator('#call119').inner_text().replace('\n', ' / ') + ' | ' + p5.locator('#call112').inner_text().replace('\n', ' / '))
            ja_chips = p5.evaluate("() => [...document.querySelectorAll('#mapChips .chip')].filter(c => !c.hidden).map(c => c.textContent.trim())")
            check('JA 지도 칩 — Googleマップ만 (기본)',
                  ja_chips == ['Googleマップ'], str(ja_chips))
            check_canvas_qr(p5, 'JA 구글맵', URL_GOOGLE)
            ja_link = p5.locator('#btnLinkShare').inner_text()
            ja_quick = p5.locator('#btnQuickSend').inner_text()
            check('JA 보내기 버튼 — 일본어 라벨 (現在地リンク＋メッセージを送る / QRカード写真を送る)',
                  '現在地リンク＋メッセージを送る' in ja_link and 'QRカード写真を送る' in ja_quick,
                  (ja_link + ' | ' + ja_quick).replace('\n', ' / ')[:110])
            # JA 위치 힌트 칩 — 일본어 라벨 · [場所: 建物・6〜10階] · 잔존 한글 0
            show_send(p5)
            p5.locator('.pchip[data-place="building"]').click()
            time.sleep(0.2)
            ja_places = [p5.locator('.pchip').nth(i).inner_text().strip() for i in range(4)]
            ja_floors = [p5.locator('.fchip').nth(i).inner_text().strip() for i in range(7)]
            check('JA 장소·층수 칩 — 일본어 라벨 (한글 0)',
                  ja_places == ['🏢 建物', '⛰️ 屋外・山', '🚗 道路', '🌊 水辺'] and
                  ja_floors == ['地下', '1階', '2〜5階', '6〜10階', '11〜20階', '21階〜', '屋上'] and
                  not re.findall(r'[\uac00-\ud7a3]', ''.join(ja_places + ja_floors)),
                  ' | '.join(ja_places + ja_floors))
            p5.locator('.fchip[data-floor="3"]').click()
            time.sleep(0.2)
            check('JA 위치 힌트 문구 — [場所: 建物・6〜10階]',
                  '\n[場所: 建物・6〜10階]\n' in p5.evaluate("() => window.SOSQR.shareText()") and
                  '\n[場所: 建物・6〜10階]\n' in p5.evaluate("() => window.SOSQR.copyText()"))
            p5.locator('.pchip[data-place="building"]').click()
            time.sleep(0.2)
            check('JA 위치 힌트 해제', p5.evaluate("() => window.SOSQR.getState().place") is None)
            ja_labels = [p5.locator('.sit-btn').nth(i).locator('.sit-label').inner_text().strip() for i in range(10)]
            check('JA 위급 상황 10종 — 일본어 라벨', len(ja_labels) == 10 and ja_labels[0] == 'けが・救急',
                  ja_labels[0] + ' / ' + ja_labels[9])
            show_tools(p5)
            p5.locator('.sit-btn[data-sit="0"]').click()
            time.sleep(0.25)
            ja_ment = '大けがをしました！ほとんど動けません。早く救助してください。'
            ja_copy = p5.evaluate("() => window.SOSQR.copyText()")
            ja_share = p5.evaluate("() => window.SOSQR.shareText()")
            ja_copy_re = re.compile(r'^' + re.escape(ja_ment) + r'\n現在地\(±15m\): ' + re.escape(URL_GOOGLE) +
                                    r' / 時刻: \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$')
            ja_share_re = re.compile(r'^🚨 緊急位置記録\n' + re.escape('🩹 けが・救急 — ' + ja_ment) +
                                     r'\n時刻: \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\n座標: 35\.190500, 126\.824000 \(±15m\)\n地図を開く: ' +
                                     re.escape(URL_GOOGLE) + r'$')
            check('JA 위치 링크 복사 문구 — 일본어 상황 멘트', ja_copy_re.match(ja_copy) is not None, ja_copy.replace('\n', ' / ')[:110])
            check('JA 공유 text — 일본어 멘트·좌표·지도 링크', ja_share_re.match(ja_share) is not None, ja_share.replace('\n', ' / ')[:130])
            wait_toast_gone(p5)
            show_send(p5)
            p5.evaluate("() => navigator.clipboard.writeText('')")
            p5.locator('#btnLinkShare').click()
            time.sleep(0.35)
            ja_clip = p5.evaluate("() => navigator.clipboard.readText()")
            ja_toast = p5.locator('#toast').inner_text().strip()
            check('JA 🔗 위치 링크+멘트 보내기(share 미지원) — 일본어 토스트 + 클립보드 복사',
                  ja_toast == '位置リンクとメッセージをコピーしました・貼り付けて送信' and
                  ja_share_re.match(ja_clip) is not None, ja_toast + ' / ' + (ja_clip or '').replace('\n', ' / ')[:80])
            wait_toast_gone(p5)
            hangul5 = ui_hangul(p5)
            check('JA 모드 잔존 한글 0자 (두 탭 + 속성 전체)', len(hangul5) == 0, ''.join(hangul5[:20]))
            show_send(p5)
            p5.screenshot(path=os.path.join(SHOTDIR, 'sosqr-ja.png'))
            # JA 현장 사진 합본 (배너 일본어)
            p5.set_input_files('#fileCamera', sample)
            p5.wait_for_function("() => !document.getElementById('previewModal').hidden", timeout=20000)
            p5.wait_for_function("() => document.getElementById('previewImg').naturalWidth > 0", timeout=8000)
            time.sleep(0.4)
            info_ja = check_composite(p5, 'JA 현장 사진 합본', URL_GOOGLE)
            check('JA 합본 안내 — 일본어', info_ja['meta'] == '1080×1440 PNG・現場写真＋位置QR合成', info_ja['meta'])
            check('JA 미리보기 모달 [📋 リンクをコピー] 버튼', p5.locator('#btnPreviewCopy').is_visible() and
                  p5.locator('#btnPreviewCopy').inner_text().strip() == '📋 リンクをコピー',
                  p5.locator('#btnPreviewCopy').inner_text().strip())
            modal_ja = p5.locator('#previewModal').inner_text()
            hangul_ja_m = re.findall(r'[\uac00-\ud7a3]', modal_ja)
            check('JA 미리보기 모달 잔존 한글 0자', len(hangul_ja_m) == 0, ''.join(hangul_ja_m[:20]))
            p5.screenshot(path=os.path.join(SHOTDIR, 'sosqr-ja-card.png'))
            p5.locator('#previewModal .btn-ghost.wide').click()
            p5.wait_for_function("() => document.getElementById('previewModal').hidden", timeout=3000)
            check('JA 세션 오류 0', len(e5) == 0, ' | '.join(e5[:2]))
            ctx5.close()
        except Exception as e:
            check('JA 모드 검증', False, f'예외: {e}')
            try: ctx5.close()
            except Exception: pass

        # ── 18. 고도(altitude) — 실숫자일 때만 정직하게 표시 · null이면 숨김 ──
        # (Chromium 헤드리스는 geolocation 모의에 altitude를 넘기지 않아, watchPosition을 고도 포함 객체로 모의한다)
        try:
            ctx6 = browser.new_context(
                viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                permissions=['clipboard-read', 'clipboard-write'], locale='ko-KR')
            ctx6.add_init_script("""
              (() => {
                const mk = (alt, altAcc) => ({
                  coords: { latitude: 35.1905, longitude: 126.8240, accuracy: 15,
                    altitude: alt, altitudeAccuracy: altAcc, heading: null, speed: null },
                  timestamp: Date.now()
                });
                window.__pushPos = (alt, altAcc) => { if (window.__gok) window.__gok(mk(alt, altAcc)); };
                Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
                  watchPosition: (ok) => { window.__gok = ok; setTimeout(() => ok(mk(54, 8)), 60); return 1; },
                  clearWatch: () => {},
                  getCurrentPosition: (ok) => setTimeout(() => ok(mk(54, 8)), 60)
                }});
              })();
            """)
            p6 = ctx6.new_page()
            e6 = []
            p6.on('pageerror', lambda e: e6.append(str(e)))
            p6.goto(URL, wait_until='load')
            p6.wait_for_function("() => document.getElementById('coordText').textContent.includes('35.190500, 126.824000')", timeout=15000)
            p6.wait_for_function("() => !document.getElementById('introModal').hidden", timeout=6000)
            p6.locator('#btnIntroSkip').click()
            p6.wait_for_function("() => document.getElementById('introModal').hidden", timeout=3000)
            wait_toast_gone(p6)
            alt_txt = p6.locator('#altText').inner_text().strip()
            check('고도 수신 시 — 첫 화면 고도 줄 표시 「고도 약 54m (±8m · 참고용)」',
                  p6.locator('#altRow').is_visible() and alt_txt == '고도 약 54m (±8m · 참고용)', alt_txt)
            alt_copy = p6.evaluate("() => window.SOSQR.copyText()")
            alt_share = p6.evaluate("() => window.SOSQR.shareText()")
            check('고도 — 복사·공유 문구에 자동 포함',
                  '\n고도 약 54m (±8m · 참고용)\n' in alt_copy and '\n고도 약 54m (±8m · 참고용)\n' in alt_share,
                  alt_copy.replace('\n', ' / '))
            check('고도 — 층수를 지어내지 않음 (층·호수 문구 0)',
                  not re.search(r'\d+\s*층', alt_copy) and not re.search(r'\d+\s*층', alt_share))
            p6.screenshot(path=os.path.join(SHOTDIR, 'sosqr-v5-alt.png'))
            # 고도가 null인 위치 업데이트가 오면 고도 줄 숨김
            p6.evaluate("() => window.__pushPos(null, null)")
            time.sleep(0.35)
            check('고도 null 업데이트 시 고도 줄 숨김', p6.locator('#altRow').is_hidden() and
                  '고도' not in p6.evaluate("() => window.SOSQR.copyText()") and
                  p6.evaluate("() => window.SOSQR.getState().alt") is None)
            check('고도 세션 오류 0', len(e6) == 0, ' | '.join(e6[:2]))
            ctx6.close()
        except Exception as e:
            check('고도 검증', False, f'예외: {e}')
            try: ctx6.close()
            except Exception: pass

        browser.close()

    total = len(results)
    passed = sum(1 for r in results if r['ok'])
    print(f'\n결과: {passed}/{total} PASS')
    fails = [r for r in results if not r['ok']]
    if fails:
        print('실패 항목:')
        for r in fails:
            print(' -', r['name'], '—', r['detail'])
    # 검증 리포트 저장
    try:
        with open(os.path.join(SHOTDIR, 'sosqr-verify.json'), 'w', encoding='utf-8') as f:
            json.dump({'url': URL, 'passed': passed, 'total': total, 'results': results}, f, ensure_ascii=False, indent=1)
    except Exception:
        pass
    return 0 if passed == total else 1


if __name__ == '__main__':
    sys.exit(main())
