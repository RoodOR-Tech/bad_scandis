#!/usr/bin/env python3
"""
Stage 4: Germany ("Oktoberfest Overdrive") + Tier 4 Altered Beast Evolution Atlas Builder.
Produces 6 crisp PNG atlases in public/sprites/:
  1. bavarian_bouncer_atlas.png  (4x2 of 128x128)
  2. techno_raver_atlas.png      (4x2 of 128x128)
  3. pretzel_knight_atlas.png    (4x2 of 128x128)
  4. mecha_klaus_atlas.png       (4x2 of 160x160 — Stage 4 Boss Mecha-Klaus)
  5. odin_tier4_atlas.png        (5x4 of 128x128 — 19-frame Tier 4 Valkyrie Warlord Odin)
  6. ant_tier4_atlas.png         (5x4 of 128x128 — 19-frame Tier 4 Valkyrie Warlord El Monstro)
"""

import os
from PIL import Image
import build_enemy_atlases as b

BRAIN_DIR = b.BRAIN_DIR
OUT_DIR = b.OUT_DIR


def forge_tier4_hero_atlas(src_path: str, out_path: str, hero: str) -> None:
    """Altered Beast Tier 4 'Valkyrie Warlord' Pixel-Art Evolution across all 19 frames!
    - Towering mythic stature (+17%..+19% width, +10%..+11% height vs Tier 1)
    - Odin: Obsidian-Black & Molten-Gold Valkyrie Warlord Coat, Blazing White-Gold Tunic, Crimson-Iron Greaves & Bold Gold Rim!
    - El Monstro: Titan Electric-Violet/Steel Berserker Vest, Blazing Gold-Crimson Shirt, Plasma Cyan War-Axe Guitar & Electric Rim!
    """
    src = Image.open(src_path).convert("RGBA")
    cols, rows = 5, 4
    cell_w, cell_h = 128, 128
    foot_y = 122
    out = Image.new("RGBA", (cols * cell_w, rows * cell_h), (0, 0, 0, 0))

    scale_x = 1.17 if hero == "odin" else 1.19
    scale_y = 1.10 if hero == "odin" else 1.11

    for idx in range(19):
        r = idx // cols
        c = idx % cols
        cell = src.crop((c * cell_w, r * cell_h, (c + 1) * cell_w, (r + 1) * cell_h))
        bbox = cell.getbbox()
        if not bbox:
            continue
        sub = cell.crop(bbox)
        sw, sh = sub.size

        px = sub.load()
        for y in range(sh):
            for x in range(sw):
                rr, gg, bb, aa = px[x, y]
                if aa == 0:
                    continue

                if hero == "odin":
                    # Olive coat -> Obsidian-Black & Burnished Molten-Gold Valkyrie Armor Coat!
                    if gg > bb + 12 and rr > bb + 8 and abs(rr - gg) < 30 and gg < 175:
                        lum = (rr + gg) // 2
                        if lum > 102:
                            px[x, y] = (
                                min(255, int(rr * 1.48 + 48)),
                                min(225, int(gg * 1.12 + 26)),
                                max(20, int(bb * 0.4)),
                                255,
                            )
                        else:
                            px[x, y] = (
                                max(22, int(rr * 0.34)),
                                max(20, int(gg * 0.32)),
                                max(34, int(bb * 0.62 + 12)),
                                255,
                            )
                    # Burnt orange shirt -> Blazing White-Gold Valkyrie Radiant Breastplate!
                    elif rr > 140 and gg > 55 and gg < 145 and bb < 80 and (rr - bb) > 75:
                        px[x, y] = (
                            255,
                            min(255, int(gg * 1.8 + 65)),
                            min(235, int(bb * 1.8 + 110)),
                            255,
                        )
                    # Jeans -> Crimson-Steel Warlord Greaves!
                    elif bb > rr + 10 and bb > 52 and y > int(sh * 0.45):
                        px[x, y] = (
                            min(255, int(bb * 0.92 + 28)),
                            max(18, int(gg * 0.38)),
                            max(28, int(rr * 0.55 + 18)),
                            255,
                        )
                    # Glasses/eyes -> blazing solar-gold eyes!
                    elif y < int(sh * 0.28) and rr > 170 and gg > 185 and bb > 185:
                        px[x, y] = (255, 245, 110, 255)
                else:
                    # Protect natural muscular bronze skin tones completely!
                    is_skin = rr > 145 and gg > 80 and bb > 55 and rr > gg > bb and (rr - bb) < 120
                    if not is_skin:
                        # Crimson biker vest -> Blazing Electric-Violet & Gold Titan Armor Vest!
                        if rr > 85 and rr > gg * 1.7 and rr > bb * 1.3 and gg < 80:
                            px[x, y] = (
                                min(255, int(rr * 1.12 + 45)),
                                max(32, int(gg * 0.72 + 18)),
                                min(255, int(rr * 1.35 + 95)),
                                255,
                            )
                        # Olive tee -> Molten Amber-Gold Berserker Battle Shirt!
                        elif gg > bb + 10 and abs(rr - gg) < 28 and gg < 145:
                            px[x, y] = (
                                min(255, int(rr * 1.65 + 58)),
                                min(215, int(gg * 1.25 + 28)),
                                max(20, int(bb * 0.4)),
                                255,
                            )
                        # War-Axe Guitar -> Blazing Electric Cyan-White Storm-Axe!
                        elif bb > 130 and gg > 130 and rr > 100 and abs(rr - bb) < 60:
                            px[x, y] = (
                                min(255, int(rr * 0.9 + 85)),
                                255,
                                255,
                                255,
                            )
                        # Bright eye whites -> blazing electric violet-cyan eyes!
                        elif y < int(sh * 0.26) and rr > 205 and gg > 205 and bb > 205:
                            px[x, y] = (210, 175, 255, 255)

        nw = min(cell_w - 4, max(1, int(round(sw * scale_x))))
        nh = min(cell_h - 4, max(1, int(round(sh * scale_y))))
        bulked = sub.resize((nw, nh), Image.Resampling.LANCZOS)

        bpx = bulked.load()
        for y in range(nh):
            for x in range(nw):
                rr, gg, bb, aa = bpx[x, y]
                if aa < 120:
                    bpx[x, y] = (0, 0, 0, 0)
                else:
                    bpx[x, y] = (rr, gg, bb, 255)

        # Tier 4 radiant Valkyrie Warlord outer silhouette rim highlight (gold / electric violet-cyan!)
        rim_col = (255, 224, 72, 255) if hero == "odin" else (216, 148, 255, 255)
        rim_pts: list[tuple[int, int]] = []
        for y in range(1, int(nh * 0.85)):
            for x in range(1, nw - 1):
                if bpx[x, y][3] == 0:
                    continue
                if (
                    bpx[x, y - 1][3] == 0
                    or (x + 1 < nw and bpx[x + 1, y][3] == 0 and y < int(nh * 0.72))
                    or (x > 0 and bpx[x - 1, y][3] == 0 and y < int(nh * 0.62))
                ):
                    rr, gg, bb, _ = bpx[x, y]
                    if rr + gg + bb < 155:
                        rim_pts.append((x, y))
        for x, y in rim_pts:
            bpx[x, y] = rim_col

        new_cell = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
        orig_cx = (bbox[0] + bbox[2]) / 2.0
        dest_x = max(2, min(cell_w - nw - 2, int(round(orig_cx - nw / 2.0))))
        orig_bottom = bbox[3]
        dest_y = max(2, min(cell_h - nh, int(round(orig_bottom - nh))))
        if orig_bottom >= 118:
            dest_y = max(2, min(cell_h - nh, foot_y - nh))
        new_cell.alpha_composite(bulked, (dest_x, dest_y))
        out.alpha_composite(new_cell, (c * cell_w, r * cell_h))

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    out.save(out_path, "PNG", optimize=True)
    print(f"Wrote {out_path} ({out.size[0]}x{out.size[1]}, 19 Tier-4 frames)")


def main() -> None:
    # 1. BAVARIAN BOUNCER (~96px burly Oktoberfest beer-hall bruiser)
    bav = b.slice_grid(f"{BRAIN_DIR}/enemy_bavarian_bouncer_1798757452715.jpg", 4, 2)
    s_bav = 96.0 / max(1, bav[0].height)
    bav_cells = [
        b.place_in_cell(bav[0], s_bav, 128, 128, 122),                # 0: idle guard w/ beer stein
        b.place_in_cell(bav[1], s_bav, 128, 128, 122),                # 1: walk_0
        b.place_in_cell(bav[2], s_bav, 128, 128, 122),                # 2: walk_1
        b.place_in_cell(bav[3], s_bav, 128, 128, 122),                # 3: stein windup
        b.place_in_cell(bav[4], s_bav, 128, 128, 122, "left_anchor"), # 4: heavy beer stein smash!
        b.place_in_cell(bav[5], s_bav, 128, 128, 122),                # 5: hurt recoil
        b.place_in_cell(bav[6], s_bav, 128, 128, 122, "center", 2),   # 6: knocked down flat
        b.place_in_cell(bav[7], s_bav, 128, 128, 122),                # 7: getup
    ]
    b.build_atlas(bav_cells, f"{OUT_DIR}/bavarian_bouncer_atlas.png", 128, 128)

    # 2. BERLIN TECHNO RAVER (~90px agile UV-baton club striker)
    rave = b.slice_grid(f"{BRAIN_DIR}/enemy_techno_raver_1798757460354.jpg", 4, 2)
    s_rave = 90.0 / max(1, rave[0].height)
    rave_cells = [
        b.place_in_cell(rave[0], s_rave, 128, 128, 122),                # 0: idle guard
        b.place_in_cell(rave[1], s_rave, 128, 128, 122),                # 1: run_0
        b.place_in_cell(rave[2], s_rave, 128, 128, 122),                # 2: run_1
        b.place_in_cell(rave[3], s_rave, 128, 128, 122),                # 3: windup
        b.place_in_cell(rave[4], s_rave, 128, 128, 122, "left_anchor"), # 4: twin baton cross strike
        b.place_in_cell(rave[5], s_rave, 128, 128, 122),                # 5: hurt
        b.place_in_cell(rave[6], s_rave, 128, 128, 122, "center", 2),   # 6: knockdown
        b.place_in_cell(rave[7], s_rave, 128, 128, 122),                # 7: getup
    ]
    b.build_atlas(rave_cells, f"{OUT_DIR}/techno_raver_atlas.png", 128, 128)

    # 3. PRETZEL KNIGHT (~104px tall armored knight w/ breakable Pretzel Shield!)
    kn = b.slice_grid(f"{BRAIN_DIR}/enemy_pretzel_knight_1798757456980.jpg", 4, 2)
    s_kn = 104.0 / max(1, kn[0].height)
    kn_cells = [
        b.place_in_cell(kn[0], s_kn, 128, 128, 122),                # 0: shielded guard
        b.place_in_cell(kn[1], s_kn, 128, 128, 122),                # 1: walk_0 (shielded)
        b.place_in_cell(kn[2], s_kn, 128, 128, 122),                # 2: walk_1 (shielded)
        b.place_in_cell(kn[3], s_kn, 128, 128, 122),                # 3: unshielded angry mace swing!
        b.place_in_cell(kn[4], s_kn, 128, 128, 122, "left_anchor"), # 4: pretzel shield-bash charge
        b.place_in_cell(kn[5], s_kn, 128, 128, 122),                # 5: hurt
        b.place_in_cell(kn[6], s_kn, 128, 128, 122, "center", 2),   # 6: knockdown
        b.place_in_cell(kn[7], s_kn, 128, 128, 122),                # 7: battle roar
    ]
    b.build_atlas(kn_cells, f"{OUT_DIR}/pretzel_knight_atlas.png", 128, 128)

    # 4. STAGE 4 BOSS: MECHA-KLAUS (160x160 gigantic Bavarian diesel-mech boss!)
    mk = b.slice_grid(f"{BRAIN_DIR}/boss_mecha_klaus_1798757460796.jpg", 4, 2, strip_pale_pink=True)
    s_mk = 128.0 / max(1, mk[0].height)
    mk_cells = [
        b.place_in_cell(mk[0], s_mk, 160, 160, 152),                # 0: towering mech idle
        b.place_in_cell(mk[1], s_mk, 160, 160, 152),                # 1: heavy stomp walk
        b.place_in_cell(mk[2], s_mk, 160, 160, 152),                # 2: rocket gauntlet windup
        b.place_in_cell(mk[3], s_mk, 160, 160, 152, "left_anchor"), # 3: rocket-gauntlet punch slam!
        b.place_in_cell(mk[4], s_mk, 160, 160, 152, "left_anchor"), # 4: pressurized keg toss
        b.place_in_cell(mk[5], s_mk, 160, 160, 152),                # 5: Phase 2 Overdrive jet-roar!
        b.place_in_cell(mk[6], s_mk, 160, 160, 152),                # 6: hurt sparking recoil
        b.place_in_cell(mk[7], s_mk, 160, 160, 152, "center", 2),   # 7: defeated kneeling collapse
    ]
    b.build_atlas(mk_cells, f"{OUT_DIR}/mecha_klaus_atlas.png", 160, 160)

    # 5 & 6. TIER 4 ALTERED BEAST "VALKYRIE WARLORD" HEROES (ALL 19 FRAMES!)
    forge_tier4_hero_atlas(f"{OUT_DIR}/odin_atlas.png", f"{OUT_DIR}/odin_tier4_atlas.png", "odin")
    forge_tier4_hero_atlas(f"{OUT_DIR}/ant_atlas.png", f"{OUT_DIR}/ant_tier4_atlas.png", "ant")


if __name__ == "__main__":
    main()
