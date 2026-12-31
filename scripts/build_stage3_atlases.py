#!/usr/bin/env python3
"""
Stage 3: Denmark ("The Smorrebrod Showdown") + Tier 3 Altered Beast Evolution Atlas Builder.
Produces 6 crisp PNG atlases in public/sprites/:
  1. hygge_assassin_atlas.png    (4x2 of 128x128)
  2. viking_cosplayer_atlas.png  (4x2 of 128x128)
  3. minimalist_thug_atlas.png   (4x2 of 128x128)
  4. baron_flatpack_atlas.png    (4x2 of 160x160 — Stage 3 Boss Baron Von Flatpack)
  5. odin_tier3_atlas.png        (5x4 of 128x128 — 19-frame Tier 3 Storm-Forged Odin)
  6. ant_tier3_atlas.png         (5x4 of 128x128 — 19-frame Tier 3 Storm-Forged El Monstro)
"""

import os
from PIL import Image
import build_enemy_atlases as b

BRAIN_DIR = b.BRAIN_DIR
OUT_DIR = b.OUT_DIR


def forge_tier3_hero_atlas(src_path: str, out_path: str, hero: str) -> None:
    """Altered Beast Tier 3 'Storm-Forged Einherjar' Pixel-Art Evolution across all 19 frames!
    - Even bigger, broader, more intimidating mythic frame (+12% width, +7% height vs Tier 1)
    - Odin: Royal Valhallan Deep-Indigo & Molten-Gold Battle Coat + radiant gold-white aura rim!
    - El Monstro: Storm-Forged Crimson/Gold Armored Vest + radiant electric-cyan/white lightning rim!
    """
    src = Image.open(src_path).convert("RGBA")
    cols, rows = 5, 4
    cell_w, cell_h = 128, 128
    foot_y = 122
    out = Image.new("RGBA", (cols * cell_w, rows * cell_h), (0, 0, 0, 0))

    scale_x = 1.12 if hero == "odin" else 1.14
    scale_y = 1.07 if hero == "odin" else 1.08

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
                    # Olive coat -> Royal Valhallan Midnight-Crimson & Gold-Trimmed War Coat!
                    if gg > bb + 12 and rr > bb + 8 and abs(rr - gg) < 30 and gg < 175:
                        px[x, y] = (
                            min(255, int(rr * 0.92 + 28)),
                            max(18, int(gg * 0.28)),
                            max(26, int(bb * 0.55 + 22)),
                            255,
                        )
                    # Burnt orange shirt -> Blazing Solar Gold-White Einherjar Armor Tunic!
                    elif rr > 140 and gg > 55 and gg < 145 and bb < 80 and (rr - bb) > 75:
                        px[x, y] = (
                            255,
                            min(252, int(gg * 1.65 + 48)),
                            min(210, int(bb * 1.4 + 70)),
                            255,
                        )
                    # Jeans -> Deep armored obsidian-blue battle greaves
                    elif bb > rr + 10 and bb > 52 and y > int(sh * 0.45):
                        px[x, y] = (
                            max(16, int(rr * 0.65)),
                            max(22, int(gg * 0.72)),
                            min(255, int(bb * 1.15 + 16)),
                            255,
                        )
                    # Glasses/eyes -> radiant white-gold Odin eyes!
                    elif y < int(sh * 0.28) and rr > 170 and gg > 185 and bb > 185:
                        px[x, y] = (255, 248, 165, 255)
                else:
                    # Protect natural muscular bronze skin tones completely!
                    is_skin = rr > 145 and gg > 80 and bb > 55 and rr > gg > bb and (rr - bb) < 120
                    if not is_skin:
                        # Crimson biker vest -> Blazing Electric-Blue & Gold Storm-Plate Vest!
                        if rr > 85 and rr > gg * 1.7 and rr > bb * 1.3 and gg < 80:
                            px[x, y] = (
                                max(36, int(rr * 0.32)),
                                min(255, int(gg * 1.9 + 115)),
                                255,
                                255,
                            )
                        # Olive tee -> Royal Storm-Crimson Berserker Shirt!
                        elif gg > bb + 10 and abs(rr - gg) < 28 and gg < 145:
                            px[x, y] = (
                                min(255, int(rr * 1.35 + 42)),
                                max(20, int(gg * 0.35)),
                                max(28, int(bb * 0.55 + 18)),
                                255,
                            )
                        # War-Axe Guitar silver steel -> Blazing White-Cyan Thor Lightning Steel!
                        elif bb > 130 and gg > 130 and rr > 100 and abs(rr - bb) < 60:
                            px[x, y] = (
                                min(255, int(rr * 0.85 + 75)),
                                255,
                                255,
                                255,
                            )
                        # Bright eye whites -> blazing white-cyan lightning eyes!
                        elif y < int(sh * 0.26) and rr > 205 and gg > 205 and bb > 205:
                            px[x, y] = (175, 252, 255, 255)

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

        # Tier 3 radiant Storm-Forged outer silhouette rim highlight (brighter & fuller than Tier 2!)
        rim_col = (255, 236, 118, 255) if hero == "odin" else (130, 248, 255, 255)
        rim_pts: list[tuple[int, int]] = []
        for y in range(1, int(nh * 0.82)):
            for x in range(1, nw - 1):
                if bpx[x, y][3] == 0:
                    continue
                if (
                    bpx[x, y - 1][3] == 0
                    or (x + 1 < nw and bpx[x + 1, y][3] == 0 and y < int(nh * 0.68))
                    or (x > 0 and bpx[x - 1, y][3] == 0 and y < int(nh * 0.55))
                ):
                    rr, gg, bb, _ = bpx[x, y]
                    if rr + gg + bb < 145:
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
    print(f"Wrote {out_path} ({out.size[0]}x{out.size[1]}, 19 Tier-3 frames)")


def main() -> None:
    # 1. HYGGE ASSASSIN (~88px agile Danish ninja)
    hygge = b.slice_grid(f"{BRAIN_DIR}/enemy_hygge_assassin_1798755328255.jpg", 4, 2)
    s_hygge = 88.0 / max(1, hygge[1].height)
    hygge_cells = [
        b.place_in_cell(hygge[0], s_hygge, 128, 128, 122),                # 0: idle guard
        b.place_in_cell(hygge[1], s_hygge, 128, 128, 122),                # 1: walk_0
        b.place_in_cell(hygge[2], s_hygge, 128, 128, 122),                # 2: walk_1
        b.place_in_cell(hygge[3], s_hygge, 128, 128, 122),                # 3: windup
        b.place_in_cell(hygge[4], s_hygge, 128, 128, 122, "left_anchor"), # 4: twin dagger cross-slash
        b.place_in_cell(hygge[5], s_hygge, 128, 128, 122),                # 5: hurt
        b.place_in_cell(hygge[6], s_hygge, 128, 128, 122, "center", 2),   # 6: knockdown
        b.place_in_cell(hygge[7], s_hygge, 128, 128, 122),                # 7: getup
    ]
    b.build_atlas(hygge_cells, f"{OUT_DIR}/hygge_assassin_atlas.png", 128, 128)

    # 2. HEAVYWEIGHT VIKING COSPLAYER (~104px tall w/ horned helmet!)
    vik = b.slice_grid(f"{BRAIN_DIR}/enemy_viking_cosplayer_1798755331127.jpg", 4, 2)
    s_vik = 104.0 / max(1, vik[1].height)
    vik_cells = [
        b.place_in_cell(vik[0], s_vik, 128, 128, 122),                # 0: shielded guard
        b.place_in_cell(vik[1], s_vik, 128, 128, 122),                # 1: walk_0 (shielded)
        b.place_in_cell(vik[2], s_vik, 128, 128, 122),                # 2: walk_1 (shielded)
        b.place_in_cell(vik[3], s_vik, 128, 128, 122),                # 3: unshielded axe stance
        b.place_in_cell(vik[4], s_vik, 128, 128, 122, "left_anchor"), # 4: shield bash / axe charge
        b.place_in_cell(vik[5], s_vik, 128, 128, 122),                # 5: hurt
        b.place_in_cell(vik[6], s_vik, 128, 128, 122, "center", 2),   # 6: knockdown
        b.place_in_cell(vik[7], s_vik, 128, 128, 122),                # 7: battle roar
    ]
    b.build_atlas(vik_cells, f"{OUT_DIR}/viking_cosplayer_atlas.png", 128, 128)

    # 3. MINIMALIST STREET THUG (~92px stylish kickboxer)
    mini = b.slice_grid(f"{BRAIN_DIR}/enemy_minimalist_thug_1798755349086.jpg", 4, 2)
    s_mini = 92.0 / max(1, mini[1].height)
    mini_cells = [
        b.place_in_cell(mini[0], s_mini, 128, 128, 122),                # 0: kickboxing guard
        b.place_in_cell(mini[1], s_mini, 128, 128, 122),                # 1: walk_0
        b.place_in_cell(mini[2], s_mini, 128, 128, 122),                # 2: walk_1
        b.place_in_cell(mini[3], s_mini, 128, 128, 122),                # 3: high-kick windup
        b.place_in_cell(mini[4], s_mini, 128, 128, 122, "left_anchor"), # 4: sharp snap-kick!
        b.place_in_cell(mini[5], s_mini, 128, 128, 122),                # 5: hurt
        b.place_in_cell(mini[6], s_mini, 128, 128, 122, "center", 2),   # 6: knockdown
        b.place_in_cell(mini[7], s_mini, 128, 128, 122),                # 7: getup
    ]
    b.build_atlas(mini_cells, f"{OUT_DIR}/minimalist_thug_atlas.png", 128, 128)

    # 4. STAGE 3 BOSS: BARON VON FLATPACK (160x160 massive boss!)
    baron = b.slice_grid(f"{BRAIN_DIR}/boss_baron_flatpack_1798755330372.jpg", 4, 2, strip_pale_pink=True)
    # Strip detached floating hex-bolt on throw frame 4 so our live spinning projectile flies cleanly
    baron_throw = b.strip_detached_components(baron[4].copy(), keep_largest_only=True)
    baron_roar = b.strip_detached_components(baron[5].copy(), keep_largest_only=True)
    s_baron = 122.0 / max(1, baron[0].height)
    baron_cells = [
        b.place_in_cell(baron[0], s_baron, 160, 160, 152),                   # 0: boss idle w/ Allen-Key hammer
        b.place_in_cell(baron[1], s_baron, 160, 160, 152),                   # 1: heavy stomp walk
        b.place_in_cell(baron[2], s_baron, 160, 160, 152),                   # 2: overhead Allen-Key windup
        b.place_in_cell(baron[3], s_baron, 160, 160, 152, "left_anchor"),    # 3: seismic hammer slam!
        b.place_in_cell(baron_throw, s_baron, 160, 160, 152, "left_anchor"), # 4: hex-bolt throw
        b.place_in_cell(baron_roar, s_baron, 160, 160, 152),                 # 5: Phase 2 Allen-Key Overdrive roar!
        b.place_in_cell(baron[6], s_baron, 160, 160, 152),                   # 6: hurt recoil
        b.place_in_cell(baron[7], s_baron, 160, 160, 152, "center", 2),      # 7: defeated flat
    ]
    b.build_atlas(baron_cells, f"{OUT_DIR}/baron_flatpack_atlas.png", 160, 160)

    # 5 & 6. TIER 3 ALTERED BEAST "STORM-FORGED EINHERJAR" HEROES (ALL 19 FRAMES!)
    forge_tier3_hero_atlas(f"{OUT_DIR}/odin_atlas.png", f"{OUT_DIR}/odin_tier3_atlas.png", "odin")
    forge_tier3_hero_atlas(f"{OUT_DIR}/ant_atlas.png", f"{OUT_DIR}/ant_tier3_atlas.png", "ant")


if __name__ == "__main__":
    main()
