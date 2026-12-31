#!/usr/bin/env python3
"""
Pure-PIL sprite-sheet slicer, magenta chroma-key remover (including enclosed wheel-spoke
pockets), defringer, and foot-anchored Hi-Bit atlas packer for all Stage 1 enemies & boss:
  - hipster_ninja_atlas.png      (4x2 of 128x128, pivot 64, 122)
  - aggressive_barista_atlas.png (4x2 of 128x128, pivot 64, 122)
  - unicycle_bruiser_atlas.png   (4x2 of 128x128, pivot 64, 122)
  - subzero_cyclist_atlas.png    (4x2 of 160x160, pivot 80, 152)
"""

import os
from collections import deque
from PIL import Image

BRAIN_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/28875250-8b99-45a1-b363-81da37a2baf7"
OUT_DIR = "/home/antigravity/RoodOR-Tech/bad_scandis/public/sprites"


def remove_magenta_bg(pil_img: Image.Image, strip_pale_pink: bool = False) -> Image.Image:
    """Chroma-key neon magenta (#FF00FF), enclosed pockets (wheel spokes/legs), and pink fringes."""
    img = pil_img.convert("RGBA")
    w, h = img.size
    px = img.load()

    def mag_diff(r: int, g: int, b: int) -> int:
        return ((r + b) >> 1) - g

    visited = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()

    def try_seed(x: int, y: int) -> None:
        if visited[y][x]:
            return
        r, g, b, _ = px[x, y]
        if mag_diff(r, g, b) > 52 and r > 120 and b > 120 and g < 155:
            visited[y][x] = True
            q.append((x, y))

    for x in range(w):
        try_seed(x, 0)
        try_seed(x, h - 1)
    for y in range(h):
        try_seed(0, y)
        try_seed(w - 1, y)

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, _ = px[nx, ny]
                if mag_diff(r, g, b) > 34 and r > 98 and b > 98 and g < 160:
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Remove flood-filled exterior + enclosed magenta pockets (inside bike/unicycle wheels & arms)
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            md = mag_diff(r, g, b)
            is_enclosed_magenta = md > 58 and r > 135 and b > 135 and g < 145
            is_pink_mist = strip_pale_pink and md > 26 and r > 155 and b > 165 and r > g + 16 and b > g + 18
            if visited[y][x] or is_enclosed_magenta or is_pink_mist:
                px[x, y] = (0, 0, 0, 0)

    # Edge defringe pass: turn magenta-tinted border pixels into crisp dark outline or transparent
    fringe_coords: list[tuple[int, int, bool]] = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            md = mag_diff(r, g, b)
            if md <= 18:
                continue
            near_trans = False
            for ny in range(max(0, y - 1), min(h, y + 2)):
                for nx in range(max(0, x - 1), min(w, x + 2)):
                    if px[nx, ny][3] == 0:
                        near_trans = True
                        break
                if near_trans:
                    break
            if near_trans:
                fringe_coords.append((x, y, md > 40))

    for x, y, kill in fringe_coords:
        if kill:
            px[x, y] = (0, 0, 0, 0)
        else:
            px[x, y] = (16, 19, 28, 255)

    return img


def strip_detached_components(
    img: Image.Image,
    min_ratio: float = 0.02,
    keep_largest_only: bool = False,
) -> Image.Image:
    """Remove stray floating specks via 4-connected BFS."""
    w, h = img.size
    px = img.load()
    visited = [[False] * w for _ in range(h)]
    comps: list[list[tuple[int, int]]] = []

    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0 or visited[y][x]:
                continue
            comp: list[tuple[int, int]] = []
            q: deque[tuple[int, int]] = deque([(x, y)])
            visited[y][x] = True
            while q:
                cx, cy = q.popleft()
                comp.append((cx, cy))
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx] and px[nx, ny][3] > 0:
                        visited[ny][nx] = True
                        q.append((nx, ny))
            comps.append(comp)

    if not comps:
        return img

    comps.sort(key=len, reverse=True)
    largest = len(comps[0])
    for idx, comp in enumerate(comps):
        if idx == 0:
            continue
        if keep_largest_only or len(comp) < max(35, int(largest * min_ratio)):
            for x, y in comp:
                px[x, y] = (0, 0, 0, 0)

    bbox = img.getbbox()
    return img.crop(bbox) if bbox else img


def slice_grid(
    path: str,
    cols: int,
    rows: int,
    strip_pale_pink: bool = False,
    keep_largest_only: bool = False,
) -> list[Image.Image]:
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    cw = w / cols
    ch = h / rows
    frames: list[Image.Image] = []
    for r in range(rows):
        for c in range(cols):
            x0 = int(round(c * cw))
            y0 = int(round(r * ch))
            x1 = int(round((c + 1) * cw))
            y1 = int(round((r + 1) * ch))
            sub = im.crop((x0, y0, x1, y1))
            clean = remove_magenta_bg(sub, strip_pale_pink=strip_pale_pink)
            clean = strip_detached_components(
                clean, min_ratio=0.02, keep_largest_only=keep_largest_only
            )
            frames.append(clean)
    return frames


def place_in_cell(
    sprite: Image.Image,
    scale: float,
    cell_w: int,
    cell_h: int,
    foot_y: int,
    align_x: str = "center",
    y_offset: int = 0,
) -> Image.Image:
    nw = max(1, int(round(sprite.width * scale)))
    nh = max(1, int(round(sprite.height * scale)))

    max_w = cell_w - 4
    max_h = cell_h - 4
    if nw > max_w or nh > max_h:
        fit = min(max_w / nw, max_h / nh)
        nw = max(1, int(round(nw * fit)))
        nh = max(1, int(round(nh * fit)))

    resized = sprite.resize((nw, nh), Image.Resampling.LANCZOS)
    px = resized.load()
    for y in range(nh):
        for x in range(nw):
            r, g, b, a = px[x, y]
            if a < 115:
                px[x, y] = (0, 0, 0, 0)
            else:
                md = ((r + b) >> 1) - g
                if md > 30 and r > 88 and b > 88:
                    px[x, y] = (16, 19, 28, 255)
                else:
                    px[x, y] = (r, g, b, 255)

    cell = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
    if align_x == "left_anchor":
        cx = max(2, min(cell_w - nw - 2, int(cell_w * 0.5 - nw * 0.38)))
    else:
        cx = (cell_w - nw) // 2
    cy = max(2, min(cell_h - nh, foot_y - nh + y_offset))
    cell.alpha_composite(resized, (cx, cy))
    return cell


def build_atlas(
    cells: list[Image.Image],
    out_path: str,
    cell_w: int,
    cell_h: int,
    cols: int = 4,
    rows: int = 2,
) -> None:
    atlas = Image.new("RGBA", (cols * cell_w, rows * cell_h), (0, 0, 0, 0))
    for idx, cell in enumerate(cells):
        r = idx // cols
        c = idx % cols
        atlas.alpha_composite(cell, (c * cell_w, r * cell_h))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    atlas.save(out_path, "PNG", optimize=True)
    print(f"Wrote {out_path} ({atlas.size[0]}x{atlas.size[1]}, {len(cells)} frames)")


def main() -> None:
    # 1. HIPSTER NINJA PUNK (agile ~86px standing height)
    ninja = slice_grid(f"{BRAIN_DIR}/enemy_hipster_ninja_1798738889118.jpg", 4, 2)
    s_ninja = 86.0 / max(1, ninja[1].height)
    ninja_cells = [
        place_in_cell(ninja[0], s_ninja, 128, 128, 122),               # 0: idle
        place_in_cell(ninja[1], s_ninja, 128, 128, 122),               # 1: walk_0
        place_in_cell(ninja[2], s_ninja, 128, 128, 122),               # 2: walk_1
        place_in_cell(ninja[3], s_ninja, 128, 128, 122),               # 3: windup
        place_in_cell(ninja[4], s_ninja, 128, 128, 122, "left_anchor"),# 4: attack (kunai slash)
        place_in_cell(ninja[5], s_ninja, 128, 128, 122),               # 5: hurt
        place_in_cell(ninja[6], s_ninja, 128, 128, 122, "center", 2),  # 6: knockdown
        place_in_cell(ninja[7], s_ninja, 128, 128, 122),               # 7: getup
    ]
    build_atlas(ninja_cells, f"{OUT_DIR}/hipster_ninja_atlas.png", 128, 128)

    # 2. AGGRESSIVE BARISTA (~90px standing height)
    barista = slice_grid(f"{BRAIN_DIR}/enemy_barista_1798738879131.jpg", 4, 2)
    s_bar = 90.0 / max(1, barista[1].height)
    barista_cells = [
        place_in_cell(barista[0], s_bar, 128, 128, 122),               # 0: idle (shielded)
        place_in_cell(barista[1], s_bar, 128, 128, 122),               # 1: walk_0 (shielded)
        place_in_cell(barista[2], s_bar, 128, 128, 122),               # 2: walk_1 (shielded)
        place_in_cell(barista[3], s_bar, 128, 128, 122),               # 3: unshielded idle/walk
        place_in_cell(barista[4], s_bar, 128, 128, 122, "left_anchor"),# 4: throw latte
        place_in_cell(barista[5], s_bar, 128, 128, 122),               # 5: hurt
        place_in_cell(barista[6], s_bar, 128, 128, 122, "center", 2),  # 6: knockdown
        place_in_cell(barista[7], s_bar, 128, 128, 122, "left_anchor"),# 7: shield bash
    ]
    build_atlas(barista_cells, f"{OUT_DIR}/aggressive_barista_atlas.png", 128, 128)

    # 3. UNICYCLE BRUISER (huge ~98px standing on foot / ~114px tall on unicycle!)
    bruiser = slice_grid(f"{BRAIN_DIR}/enemy_unicycle_bruiser_1798738881786.jpg", 4, 2)
    s_bruiser_m = 114.0 / max(1, bruiser[0].height)
    s_bruiser_f = 98.0 / max(1, bruiser[3].height)
    bruiser_cells = [
        place_in_cell(bruiser[0], s_bruiser_m, 128, 128, 122),               # 0: mounted ride 0
        place_in_cell(bruiser[1], s_bruiser_m, 128, 128, 122),               # 1: mounted ride 1
        place_in_cell(bruiser[2], s_bruiser_m, 128, 128, 122, "left_anchor"),# 2: mounted charge ram
        place_in_cell(bruiser[3], s_bruiser_f, 128, 128, 122),               # 3: dismounted idle
        place_in_cell(bruiser[4], s_bruiser_f, 128, 128, 122),               # 4: dismounted walk
        place_in_cell(bruiser[5], s_bruiser_f, 128, 128, 122, "left_anchor"),# 5: dismounted double punch
        place_in_cell(bruiser[6], s_bruiser_f, 128, 128, 122),               # 6: hurt
        place_in_cell(bruiser[7], s_bruiser_f, 128, 128, 122, "center", 2),  # 7: knockdown
    ]
    build_atlas(bruiser_cells, f"{OUT_DIR}/unicycle_bruiser_atlas.png", 128, 128)

    # 4. STAGE 1 BOSS: THE SUB-ZERO CYCLIST (massive 160x160 cells, ~122px tall presence!)
    boss = slice_grid(
        f"{BRAIN_DIR}/boss_subzero_cyclist_1798738880861.jpg",
        4,
        2,
        strip_pale_pink=True,
        keep_largest_only=True,
    )
    s_boss = 120.0 / max(1, boss[0].height)
    boss_cells = [
        place_in_cell(boss[0], s_boss, 160, 160, 152),               # 0: cruise idle
        place_in_cell(boss[1], s_boss, 160, 160, 152),               # 1: pedal/wheelie
        place_in_cell(boss[2], s_boss, 160, 160, 152, "left_anchor"),# 2: turbo cryo charge
        place_in_cell(boss[3], s_boss, 160, 160, 152),               # 3: attack windup
        place_in_cell(boss[4], s_boss, 160, 160, 152, "left_anchor"),# 4: ice boomerang throw
        place_in_cell(boss[5], s_boss, 160, 160, 152),               # 5: Phase 2 Overdrive roar
        place_in_cell(boss[6], s_boss, 160, 160, 152),               # 6: hurt recoil
        place_in_cell(boss[7], s_boss, 160, 160, 152, "center", 2),  # 7: defeated crashed
    ]
    build_atlas(boss_cells, f"{OUT_DIR}/subzero_cyclist_atlas.png", 160, 160)


if __name__ == "__main__":
    main()
