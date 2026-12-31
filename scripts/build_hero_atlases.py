#!/usr/bin/env python3
"""
Pure-PIL sprite-sheet slicer, magenta chroma-key remover, defringer, and
128x128 foot-anchored Hi-Bit atlas packer for Odin's Marksman and El Monstro.
"""

import os
from collections import deque
from PIL import Image

BRAIN_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/28875250-8b99-45a1-b363-81da37a2baf7"
OUT_DIR = "/home/antigravity/RoodOR-Tech/bad_scandis/public/sprites"
CELL_W = 128
CELL_H = 128
FOOT_Y = 122


def remove_magenta_bg(pil_img: Image.Image) -> Image.Image:
    """Chroma-key neon magenta (#FF00FF) via flood-fill + enclosed pocket removal + edge defringing."""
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
        if mag_diff(r, g, b) > 55 and r > 125 and b > 125 and g < 150:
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
                if mag_diff(r, g, b) > 36 and r > 100 and b > 100 and g < 155:
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Remove outer flood-filled background + enclosed magenta holes (between legs/arms/straps)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if visited[y][x] or (mag_diff(r, g, b) > 76 and r > 155 and b > 155 and g < 118):
                px[x, y] = (0, 0, 0, 0)

    # Edge defringe pass: replace magenta-tinted outline pixels adjacent to transparency
    fringe_coords: list[tuple[int, int, bool]] = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            md = mag_diff(r, g, b)
            if md <= 20:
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
                # Kill severe magenta dust; turn mild fringe into crisp dark arcade outline
                fringe_coords.append((x, y, md > 48))

    for x, y, kill in fringe_coords:
        if kill:
            px[x, y] = (0, 0, 0, 0)
        else:
            px[x, y] = (16, 19, 28, 255)

    return img


def strip_detached_components(
    img: Image.Image,
    min_ratio: float = 0.025,
    keep_largest_only: bool = False,
) -> Image.Image:
    """Remove stray floating specks (or detached props like the thrown keg) via 4-connected BFS."""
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


def slice_grid(path: str, cols: int, rows: int) -> list[Image.Image]:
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
            clean = remove_magenta_bg(sub)
            clean = strip_detached_components(clean, min_ratio=0.025)
            frames.append(clean)
    return frames


def place_in_cell(
    sprite: Image.Image,
    scale: float,
    align_x: str = "center",
    y_offset: int = 0,
) -> Image.Image:
    nw = max(1, int(round(sprite.width * scale)))
    nh = max(1, int(round(sprite.height * scale)))

    max_w = CELL_W - 4
    max_h = CELL_H - 4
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
                # Extra safety defringe after Lanczos resampling
                md = ((r + b) >> 1) - g
                if md > 32 and r > 90 and b > 90:
                    px[x, y] = (16, 19, 28, 255)
                else:
                    px[x, y] = (r, g, b, 255)

    cell = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    if align_x == "left_anchor":
        cx = max(2, min(CELL_W - nw - 2, int(CELL_W * 0.5 - nw * 0.36)))
    else:
        cx = (CELL_W - nw) // 2
    cy = max(2, min(CELL_H - nh, FOOT_Y - nh + y_offset))
    cell.alpha_composite(resized, (cx, cy))
    return cell


def build_atlas(cells: list[Image.Image], out_path: str, cols: int = 5, rows: int = 4) -> None:
    atlas = Image.new("RGBA", (cols * CELL_W, rows * CELL_H), (0, 0, 0, 0))
    for idx, cell in enumerate(cells):
        r = idx // cols
        c = idx % cols
        atlas.alpha_composite(cell, (c * CELL_W, r * CELL_H))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    atlas.save(out_path, "PNG", optimize=True)
    print(f"Wrote {out_path} ({atlas.size[0]}x{atlas.size[1]}, {len(cells)} frames)")


def main() -> None:
    # === ODIN'S MARKSMAN (6'0", target standing height = 94px) ===
    odin_core = slice_grid(f"{BRAIN_DIR}/odin_sprites_core_1798737692705.jpg", 4, 2)
    odin_spec = slice_grid(f"{BRAIN_DIR}/odin_sprites_specials_1798737729192.jpg", 4, 2)
    odin_walk = slice_grid(f"{BRAIN_DIR}/odin_walk_strip_1798737769778.jpg", 4, 1)

    target_odin = 94.0
    s_core = target_odin / max(1, odin_core[0].height)
    s_walk = target_odin / max(1, odin_walk[1].height)
    # Use upright standing railgun pose (odin_spec[4]) so crouched poses stay crouched and upright poses stay 94px
    s_spec = target_odin / max(1, odin_spec[4].height)

    odin_cells = [
        place_in_cell(odin_core[0], s_core),                    # 0: idle_0
        place_in_cell(odin_core[1], s_core),                    # 1: idle_1
        place_in_cell(odin_walk[0], s_walk),                    # 2: walk_0
        place_in_cell(odin_walk[1], s_walk),                    # 3: walk_1
        place_in_cell(odin_walk[2], s_walk),                    # 4: walk_2
        place_in_cell(odin_walk[3], s_walk),                    # 5: walk_3
        place_in_cell(odin_core[4], s_core, "left_anchor"),     # 6: attack1 (jab)
        place_in_cell(odin_core[5], s_core, "left_anchor"),     # 7: attack2 (cross)
        place_in_cell(odin_core[6], s_core, "left_anchor"),     # 8: attack3 (snap front kick)
        place_in_cell(odin_core[7], s_core, "left_anchor"),     # 9: attack4 (spinning roundhouse)
        place_in_cell(odin_spec[0], s_spec, "center", -14),     # 10: air_attack (flying side kick)
        place_in_cell(odin_spec[1], s_spec, "center", 0),       # 11: dash (Sleipnir slide)
        place_in_cell(odin_spec[2], s_spec),                    # 12: charge_hold (dual blasters ready)
        place_in_cell(odin_spec[3], s_spec, "left_anchor"),     # 13: charge_attack (dual blasters firing)
        place_in_cell(odin_spec[4], s_spec, "left_anchor"),     # 14: fwd_special (Gungnir golden railgun!)
        place_in_cell(odin_spec[5], s_spec),                    # 15: def_special (Bifrost warp crouch)
        place_in_cell(odin_spec[6], s_spec),                    # 16: hurt (recoil)
        place_in_cell(odin_spec[7], s_spec, "center", 2),       # 17: knockdown (prone)
        place_in_cell(odin_spec[2], s_spec),                    # 18: overdrive / flair
    ]
    build_atlas(odin_cells, f"{OUT_DIR}/odin_atlas.png")

    # === EL MONSTRO (5'10", ~90px head-to-boot body height; +7px for back-slung War-Axe headstock) ===
    mon_core = slice_grid(f"{BRAIN_DIR}/monstro_sprites_core_1798737767273.jpg", 4, 2)
    mon_spec = slice_grid(f"{BRAIN_DIR}/monstro_sprites_specials_1798737767698.jpg", 4, 2)

    # Strip detached floating barrel from El Monstro's throw pose so the live flying keg projectile is seamless
    mon_throw = strip_detached_components(mon_spec[4].copy(), keep_largest_only=True)

    # mon_core[0] includes ~7px of guitar headstock above his head, so 97px total => ~90px true body height (5'10" vs Odin's 94px 6'0")
    sm_core = 97.0 / max(1, mon_core[0].height)
    # mon_spec[5] (upright standing Lariat without guitar above head) => exact 90px standing body height
    sm_spec = 90.0 / max(1, mon_spec[5].height)

    mon_cells = [
        place_in_cell(mon_core[0], sm_core),                    # 0: idle_0
        place_in_cell(mon_core[0], sm_core, "center", 1),       # 1: idle_1
        place_in_cell(mon_core[1], sm_core),                    # 2: walk_0
        place_in_cell(mon_core[2], sm_core),                    # 3: walk_1
        place_in_cell(mon_core[3], sm_core),                    # 4: walk_2
        place_in_cell(mon_core[2], sm_core),                    # 5: walk_3
        place_in_cell(mon_core[4], sm_core, "left_anchor"),     # 6: attack1 (heavy jab)
        place_in_cell(mon_core[5], sm_core, "left_anchor"),     # 7: attack2 (right hook)
        place_in_cell(mon_core[6], sm_core, "left_anchor"),     # 8: attack3 (boot kick)
        place_in_cell(mon_core[7], sm_core),                    # 9: attack4 (overhead hammerfist)
        place_in_cell(mon_spec[0], sm_spec, "center", -12),     # 10: air_attack (flying knee)
        place_in_cell(mon_spec[1], sm_spec, "left_anchor"),     # 11: dash (shoulder ram)
        place_in_cell(mon_spec[2], sm_spec),                    # 12: charge_hold (War-Axe Guitar overhead)
        place_in_cell(mon_spec[2], sm_spec, "left_anchor"),     # 13: charge_attack (War-Axe Guitar cleave)
        place_in_cell(mon_throw, sm_spec, "left_anchor"),       # 14: fwd_special (Mjolnir keg throw)
        place_in_cell(mon_spec[3], sm_spec),                    # 15: def_special (Fimbulwinter frost riff)
        place_in_cell(mon_spec[6], sm_spec),                    # 16: hurt (recoil)
        place_in_cell(mon_spec[7], sm_spec, "center", 2),       # 17: knockdown (prone)
        place_in_cell(mon_spec[5], sm_spec),                    # 18: overdrive (Jormungandr Lariat)
    ]
    build_atlas(mon_cells, f"{OUT_DIR}/ant_atlas.png")


if __name__ == "__main__":
    main()
