"""위급시 내위치 QR — 앱 아이콘 생성 (딥 블랙 + 시그널 레드 핀 + QR 심볼)."""
from PIL import Image, ImageDraw, ImageFilter
import math
import os

S = 1024
SS = 2  # 슈퍼샘플링 배율
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'icons')
os.makedirs(OUT, exist_ok=True)

BG = (9, 9, 12, 255)          # #09090c
GLOW = (255, 59, 48)          # #ff3b30
RED = (255, 59, 48, 255)      # #ff3b30
RED_DARK = (203, 31, 22, 255) # #cb1f16
WHITE = (255, 255, 255, 255)
BLACK = (7, 7, 10, 255)


def base(size, maskable=False, rounded=True):
    """딥 블랙 바탕 + 위쪽 은은한 레드 글로우."""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable or not rounded:
        d.rectangle([0, 0, size - 1, size - 1], fill=BG)
    else:
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.223), fill=BG)

    # 레드 글로우 (위쪽 중앙)
    glow = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    max_r = int(size * 0.70)
    for r in range(max_r, 0, -max(1, int(size * 0.012))):
        t = 1 - r / max_r
        a = int(150 * t * t)
        gd.ellipse([size * 0.5 - r, size * 0.30 - r, size * 0.5 + r, size * 0.30 + r],
                   fill=(GLOW[0], GLOW[1], GLOW[2], a))
    mask = Image.new('L', (size, size), 0)
    md = ImageDraw.Draw(mask)
    if maskable or not rounded:
        md.rectangle([0, 0, size, size], fill=255)
    else:
        md.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.223), fill=255)
    glow_clipped = Image.composite(glow, Image.new('RGBA', (size, size), (0, 0, 0, 0)), mask)
    img = Image.alpha_composite(img, glow_clipped)
    return img


def draw_icon(target=1024, maskable=False, rounded=True):
    """1024 좌표계로 그린 뒤 target 크기로 줄인다."""
    W = 1024 * SS
    size = W
    img = base(size, maskable=maskable, rounded=rounded)
    k = (0.80 if maskable else 1.0) * (size / 1024.0)
    cx = cy = size / 2.0

    def P(x, y):
        return (cx + (x - 512) * k, cy + (y - 512) * k)

    def S_(v):
        return v * k

    d = ImageDraw.Draw(img)

    # 핀 실루엣: 머리 원(중심 512,430 / 반지름 210) + 아래 꼬리점(512,872)의 물방울 모양
    head_cx, head_cy, R, tip_y = 512.0, 430.0, 210.0, 878.0
    dcy = tip_y - head_cy
    alpha = math.degrees(math.acos(R / dcy))  # 접점 각도(아래 방향 기준)
    start = 90.0 + alpha
    end = 90.0 - alpha + 360.0
    pts = []
    steps = 240
    for i in range(steps + 1):
        th = math.radians(start + (end - start) * i / steps)
        px = head_cx + R * math.cos(th)
        py = head_cy + R * math.sin(th)
        pts.append(P(px, py))
    pts.append(P(512.0, tip_y))

    # 핀 그림자
    sh = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.polygon(pts, fill=(0, 0, 0, 190))
    sh = sh.filter(ImageFilter.GaussianBlur(int(26 * k)))
    sh = sh.transform(sh.size, Image.AFFINE, (1, 0, 0, 0, 1, -int(14 * k)))
    img = Image.alpha_composite(img, sh)
    d = ImageDraw.Draw(img)

    # 핀 본체 (시그널 레드)
    d.polygon(pts, fill=RED)
    # 아래쪽 살짝 짙은 레드 음영 (꼬리 부분)
    tail_overlay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    td = ImageDraw.Draw(tail_overlay)
    td.polygon(pts, fill=RED)
    # 그라데이션 마스크: 위는 투명, 아래로 갈수록 RED_DARK
    grad = Image.new('L', (size, size), 0)
    gp = grad.load()
    y0 = int(P(0, head_cy + 40)[1])
    y1 = int(P(0, tip_y)[1])
    for y in range(size):
        if y <= y0:
            a = 0
        elif y >= y1:
            a = 150
        else:
            t = (y - y0) / (y1 - y0)
            a = int(150 * t)
        for x in range(size):
            gp[x, y] = a
    dark_layer = Image.new('RGBA', (size, size), (RED_DARK[0], RED_DARK[1], RED_DARK[2], 255))
    pin_mask = Image.new('L', (size, size), 0)
    pmd = ImageDraw.Draw(pin_mask)
    pmd.polygon(pts, fill=255)
    shade = Image.composite(dark_layer, Image.new('RGBA', (size, size), (0, 0, 0, 0)), pin_mask)
    shade.putalpha(Image.composite(grad, Image.new('L', (size, size), 0), pin_mask))
    img = Image.alpha_composite(img, shade)
    d = ImageDraw.Draw(img)

    # 핀 머리 안쪽: 흰 둥근 사각형 + QR 심볼
    box_x, box_y, box_s, box_r = 407.0, 325.0, 210.0, 46.0
    bx0, by0 = P(box_x, box_y)
    bx1, by1 = P(box_x + box_s, box_y + box_s)
    d.rounded_rectangle([bx0, by0, bx1, by1], radius=int(S_(box_r)), fill=WHITE)

    # QR 미니 심볼: 150×150 영역 안에 파인더 3개 + 데이터 3칸
    qx, qy, qs = 437.0, 355.0, 150.0

    def sq(x, y, w, col):
        a = P(qx + x, qy + y)
        b = P(qx + x + w, qy + y + w)
        d.rectangle([a[0], a[1], b[0], b[1]], fill=col)

    f = 56.0  # 파인더 한 변
    for fx, fy in ((0, 0), (qs - f, 0), (0, qs - f)):
        sq(fx, fy, f, BLACK)
        sq(fx + 10, fy + 10, f - 20, WHITE)
        sq(fx + 19, fy + 19, f - 38, BLACK)
    # 우하단 데이터 모듈 3개
    m = 18.0
    sq(qs - f + 8, qs - f + 8, m, BLACK)
    sq(qs - m, qs - f + 8, m, BLACK)
    sq(qs - f + 8, qs - m, m, BLACK)

    # (하이라이트 원은 제거 — 깔끔한 플랫 실루엣 유지)

    if target != 1024:
        img = img.resize((target, target), Image.LANCZOS)
    else:
        img = img.resize((1024, 1024), Image.LANCZOS)
    return img


def save(img, name):
    path = os.path.join(OUT, name)
    img.save(path, 'PNG', optimize=True)
    print('saved', path, img.size)


if __name__ == '__main__':
    full = draw_icon(1024, maskable=False, rounded=True)
    mask = draw_icon(1024, maskable=True, rounded=False)

    save(full.resize((512, 512), Image.LANCZOS), 'icon-512.png')
    save(full.resize((192, 192), Image.LANCZOS), 'icon-192.png')
    save(mask.resize((512, 512), Image.LANCZOS), 'icon-512-maskable.png')
    save(mask.resize((192, 192), Image.LANCZOS), 'icon-192-maskable.png')
    opaque = draw_icon(1024, maskable=False, rounded=False)
    save(opaque.resize((180, 180), Image.LANCZOS), 'apple-touch-icon.png')
    save(full.resize((32, 32), Image.LANCZOS), 'favicon-32.png')
    save(full.resize((16, 16), Image.LANCZOS), 'icon-16.png')
    save(full.resize((48, 48), Image.LANCZOS), 'favicon.png')
