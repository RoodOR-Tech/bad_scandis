#!/usr/bin/env python3
"""
Stage 2: Long Island ("Suburban Fury") + Tier 2 Altered Beast Evolution Atlas Builder.
Produces 6 crisp PNG atlases in public/sprites/:
  1. tracksuit_goon_atlas.png   (4x2 of 128x128)
  2. dive_seagull_atlas.png     (4x2 of 128x128)
  3. bouncer_bruiser_atlas.png  (4x2 of 128x128 — Long Island Security Enforcer)
  4. big_tony_atlas.png         (4x2 of 160x160 — Stage 2 Boss Big Tony "Two-Slices")
  5. odin_tier2_atlas.png       (5x4 of 128x128 — 19-frame Altered Beast Tier 2 Odin)
  6. ant_tier2_atlas.png        (5x4 of 128x128 — 19-frame Altered Beast Tier 2 El Monstro)
"""

import os
from PIL import Image
import build_enemy_atlases as b

BRAIN_DIR = b.BRAIN_DIR
OUT_DIR = b.OUT_DIR


def forge_bouncer_frame(raw_frame: Image.Image) -> Image.Image:
    """Palette-forge Long Island Security Enforcer from heavyweight brawler base:
    crimson plaid -> matte black security polo w/ gold trim, denim -> charcoal tactical slacks.
    """
    im = raw_frame.copy().convert("RGBA")
    w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            r, g, b_ch, a = px[x, y]
            if a == 0:
                continue
            # Crimson/red plaid flannel -> dark charcoal/obsidian security polo
            if r > 95 and r > g * 1.45 and r > b_ch * 1.35:
                lum = int(r * 0.28 + g * 0.25 + b_ch * 0.15)
                px[x, y] = (
                    max(18, min(72, lum)),
                    max(20, min(78, lum + 4)),
                    max(28, min(94, lum + 12)),
                    255,
                )
            # Bright yellow-gold suspenders -> metallic gunmetal tactical harness
            elif r > 175 and g > 135 and b_ch < 110 and (r - b_ch) > 80:
                px[x, y] = (232, 192, 74, 255)  # sharp gold security trim
            # Blue denim jeans -> sleek dark slate bouncer slacks
            elif b_ch > r + 18 and b_ch > 65:
                lum = int(r * 0.35 + g * 0.35 + b_ch * 0.3)
                px[x, y] = (
                    max(16, int(lum * 0.62)),
                    max(18, int(lum * 0.68)),
                    max(24, int(lum * 0.85)),
                    255,
                )
    return im


def forge_tier2_hero_atlas(
    src_path: str,
    out_path: str,
    hero: str,
) -> None:
    """Altered Beast Tier 2 'Runic Awakening' Pixel-Art Evolution across all 19 frames!
    - Noticeably broader, taller, more imposing stature (+7% width, +4% height, foot-anchored at y=122)
    - Armor & outfit darkened/supercharged with Norse metallic trim
    - Blazing golden (Odin) or electric-cyan (El Monstro) Norse rim-aura highlights on upper silhouettes!
    """
    src = Image.open(src_path).convert("RGBA")
    cols, rows = 5, 4
    cell_w, cell_h = 128, 128
    foot_y = 122
    out = Image.new("RGBA", (cols * cell_w, rows * cell_h), (0, 0, 0, 0))

    scale_x = 1.07 if hero == "odin" else 1.09
    scale_y = 1.04 if hero == "odin" else 1.05

    for idx in range(19):
        r = idx // cols
        c = idx % cols
        cell = src.crop((c * cell_w, r * cell_h, (c + 1) * cell_w, (r + 1) * cell_h))
        bbox = cell.getbbox()
        if not bbox:
            continue
        sub = cell.crop(bbox)
        sw, sh = sub.size

        # Recolor materials for intimidating Tier 2 "Runic Awakening" look
        px = sub.load()
        for y in range(sh):
            for x in range(sw):
                rr, gg, bb, aa = px[x, y]
                if aa == 0:
                    continue

                if hero == "odin":
                    # Olive green jacket (R≈G > B) -> Armored Obsidian-Charcoal Asgardian Coat!
                    if gg > bb + 12 and rr > bb + 8 and abs(rr - gg) < 30 and gg < 175:
                        px[x, y] = (
                            max(18, int(rr * 0.44)),
                            max(20, int(gg * 0.48)),
                            max(30, int(bb * 0.85 + 22)),
                            255,
                        )
                    # Burnt orange shirt -> Blazing Molten Gold Norse combat tunic!
                    elif rr > 140 and gg > 55 and gg < 145 and bb < 80 and (rr - bb) > 75:
                        px[x, y] = (
                            min(255, int(rr * 1.12)),
                            min(238, int(gg * 1.48 + 30)),
                            max(28, int(bb * 0.6)),
                            255,
                        )
                    # Glass lens specular / bright eye glint -> glowing Norse golden eyes!
                    elif y < int(sh * 0.28) and rr > 175 and gg > 195 and bb > 195:
                        px[x, y] = (255, 228, 92, 255)
                else:
                    # Protect warm bronze/peach skin tones completely!
                    is_skin = rr > 145 and gg > 80 and bb > 55 and rr > gg > bb and (rr - bb) < 120
                    if not is_skin:
                        # Deep crimson vest panels -> blazing glowing crimson-gold armor trim
                        if rr > 85 and rr > gg * 1.75 and rr > bb * 1.35 and gg < 80:
                            px[x, y] = (
                                min(255, int(rr * 1.25)),
                                max(20, int(gg * 0.8)),
                                max(30, int(bb * 0.9)),
                                255,
                            )
                        # Olive inner tee (R≈G > B) -> dark storm-indigo battle tee
                        elif gg > bb + 10 and abs(rr - gg) < 28 and gg < 145:
                            px[x, y] = (
                                max(18, int(rr * 0.48)),
                                max(24, int(gg * 0.56)),
                                max(44, int(bb * 1.25 + 28)),
                                255,
                            )
                        # Silver steel on War-Axe Guitar blade -> crackling electric-cyan storm steel!
                        elif bb > 135 and gg > 135 and rr > 105 and abs(rr - bb) < 55:
                            px[x, y] = (
                                max(85, int(rr * 0.65)),
                                min(255, int(gg * 1.15 + 24)),
                                255,
                                255,
                            )
                        # Bright eye whites in head zone -> blazing electric cyan Thor eyes!
                        elif y < int(sh * 0.26) and rr > 210 and gg > 210 and bb > 210:
                            px[x, y] = (110, 248, 255, 255)

        # Bulked-up Altered Beast scaling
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

        # Paint crisp 1px glowing Norse rim energy on upper-outer outline pixels (iconic Altered Beast glow!)
        rim_col = (255, 218, 78, 255) if hero == "odin" else (98, 236, 255, 255)
        rim_pts: list[tuple[int, int]] = []
        for y in range(1, int(nh * 0.72)):
            for x in range(1, nw - 1):
                if bpx[x, y][3] == 0:
                    continue
                if bpx[x, y - 1][3] == 0 or (x + 1 < nw and bpx[x + 1, y][3] == 0 and y < int(nh * 0.58)):
                    rr, gg, bb, _ = bpx[x, y]
                    if rr + gg + bb < 125:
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
    print(f"Wrote {out_path} ({out.size[0]}x{out.size[1]}, 19 Tier-2 frames)")


def main() -> None:
    # 1. TRACKSUIT GOON (Long Island agile mobster, ~90px standing)
    goon = b.slice_grid(f"{BRAIN_DIR}/enemy_tracksuit_goon_1798739461956.jpg", 4, 2)
    s_goon = 90.0 / max(1, goon[1].height)
    goon_cells = [
        b.place_in_cell(goon[0], s_goon, 128, 128, 122),                # 0: idle guard
        b.place_in_cell(goon[1], s_goon, 128, 128, 122),                # 1: walk_0
        b.place_in_cell(goon[2], s_goon, 128, 128, 122),                # 2: walk_1
        b.place_in_cell(goon[3], s_goon, 128, 128, 122),                # 3: punch windup
        b.place_in_cell(goon[4], s_goon, 128, 128, 122, "left_anchor"), # 4: brass-knuckle cross
        b.place_in_cell(goon[5], s_goon, 128, 128, 122),                # 5: hurt
        b.place_in_cell(goon[6], s_goon, 128, 128, 122, "center", 2),   # 6: knockdown
        b.place_in_cell(goon[7], s_goon, 128, 128, 122),                # 7: getup
    ]
    b.build_atlas(goon_cells, f"{OUT_DIR}/tracksuit_goon_atlas.png", 128, 128)

    # 2. BOARDWALK DIVE-BOMB SEAGULL (~66px wingspan presence, centered mid-air + grounded KO)
    gull = b.slice_grid(f"{BRAIN_DIR}/enemy_dive_seagull_1798739465494.jpg", 4, 2)
    s_gull = 64.0 / max(1, gull[0].height)
    gull_cells = [
        b.place_in_cell(gull[0], s_gull, 128, 128, 110),                # 0: flap up
        b.place_in_cell(gull[1], s_gull, 128, 128, 110),                # 1: flap down
        b.place_in_cell(gull[2], s_gull, 128, 128, 110),                # 2: aggressive glide
        b.place_in_cell(gull[3], s_gull, 128, 128, 110),                # 3: dive telegraph
        b.place_in_cell(gull[4], s_gull, 128, 128, 112, "left_anchor"), # 4: diagonal dive-bomb!
        b.place_in_cell(gull[5], s_gull, 128, 128, 110, "left_anchor"), # 5: squawk peck lunge
        b.place_in_cell(gull[6], s_gull, 128, 128, 110),                # 6: hurt ruffled
        b.place_in_cell(gull[7], s_gull, 128, 128, 122, "center", 2),   # 7: KO dizzy flat
    ]
    b.build_atlas(gull_cells, f"{OUT_DIR}/dive_seagull_atlas.png", 128, 128)

    # 3. LONG ISLAND SECURITY BOUNCER (~100px burly heavyweight forged cleanly in dark security gear!)
    base_heavy = b.slice_grid(f"{BRAIN_DIR}/enemy_unicycle_bruiser_1798738881786.jpg", 4, 2)
    enforcer = [forge_bouncer_frame(f) for f in base_heavy]
    s_enf = 100.0 / max(1, enforcer[3].height)
    enf_cells = [
        b.place_in_cell(enforcer[3], s_enf, 128, 128, 122),                # 0: heavy guard
        b.place_in_cell(enforcer[4], s_enf, 128, 128, 122),                # 1: stomp walk 0
        b.place_in_cell(enforcer[3], s_enf, 128, 128, 122, "center", -2),  # 2: stomp walk 1
        b.place_in_cell(enforcer[3], s_enf, 128, 128, 122, "center", 3),   # 3: charge windup
        b.place_in_cell(enforcer[5], s_enf, 128, 128, 122, "left_anchor"), # 4: double-fist ram/smash
        b.place_in_cell(enforcer[5], s_enf, 128, 128, 122, "left_anchor"), # 5: melee slam
        b.place_in_cell(enforcer[6], s_enf, 128, 128, 122),                # 6: hurt
        b.place_in_cell(enforcer[7], s_enf, 128, 128, 122, "center", 2),   # 7: knockdown
    ]
    b.build_atlas(enf_cells, f"{OUT_DIR}/bouncer_bruiser_atlas.png", 128, 128)

    # 4. STAGE 2 BOSS: BIG TONY "TWO-SLICES" (massive 160x160 cells, ~122px boss height!)
    tony = b.slice_grid(f"{BRAIN_DIR}/boss_big_tony_1798739467761.jpg", 4, 2, strip_pale_pink=True)
    # Strip detached floating pizza on frame 4 & stray edge bleed on frame 5!
    tony_throw = b.strip_detached_components(tony[4].copy(), keep_largest_only=True)
    tony_roar = b.strip_detached_components(tony[5].copy(), keep_largest_only=True)
    s_tony = 116.0 / max(1, tony[0].height)
    tony_cells = [
        b.place_in_cell(tony[0], s_tony, 160, 160, 152),                   # 0: idle w/ flaming peel
        b.place_in_cell(tony[1], s_tony, 160, 160, 152),                   # 1: heavy stomp walk
        b.place_in_cell(tony[2], s_tony, 160, 160, 152),                   # 2: overhead flaming peel windup
        b.place_in_cell(tony[3], s_tony, 160, 160, 152, "left_anchor"),    # 3: sweeping flaming peel cleave!
        b.place_in_cell(tony_throw, s_tony, 160, 160, 152, "left_anchor"), # 4: spinning pizza disc throw
        b.place_in_cell(tony_roar, s_tony, 160, 160, 152),                 # 5: Phase 2 Extra Cheese Overdrive roar!
        b.place_in_cell(tony[6], s_tony, 160, 160, 152),                   # 6: hurt recoil
        b.place_in_cell(tony[7], s_tony, 160, 160, 152, "center", 2),      # 7: defeated flat w/ smoking peel
    ]
    b.build_atlas(tony_cells, f"{OUT_DIR}/big_tony_atlas.png", 160, 160)

    # 5 & 6. TIER 2 ALTERED BEAST EVOLVED HEROES (ALL 19 FRAMES EACH!)
    forge_tier2_hero_atlas(f"{OUT_DIR}/odin_atlas.png", f"{OUT_DIR}/odin_tier2_atlas.png", "odin")
    forge_tier2_hero_atlas(f"{OUT_DIR}/ant_atlas.png", f"{OUT_DIR}/ant_tier2_atlas.png", "ant")


if __name__ == "__main__":
    main()
