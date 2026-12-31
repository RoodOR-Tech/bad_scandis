#!/usr/bin/env python3
"""
Stage 5: Barcelona, Spain ("The Final Tapas") + Tier 5 Full Asgardian Ascension Atlas Builder.
Produces 6 crisp PNG atlases in public/sprites/:
  1. tapas_chef_atlas.png        (4x2 of 128x128)
  2. flamenco_duelist_atlas.png  (4x2 of 128x128)
  3. mosaic_golem_atlas.png      (4x2 of 128x128)
  4. mastermind_boss_atlas.png   (4x2 of 160x160 — Final Boss El Jefe Supremo)
  5. odin_tier5_atlas.png        (5x4 of 128x128 — 19-frame Tier 5 Asgardian Ascension Odin)
  6. ant_tier5_atlas.png         (5x4 of 128x128 — 19-frame Tier 5 Thor Storm-God El Monstro)
"""

import os
from PIL import Image
import build_enemy_atlases as b

BRAIN_DIR = b.BRAIN_DIR
OUT_DIR = b.OUT_DIR


def forge_tier5_hero_atlas(src_path: str, out_path: str, hero: str) -> None:
    """Altered Beast Tier 5 'FULL ASGARDIAN ASCENSION' Pixel-Art Evolution across all 19 frames!
    - Peak mythic stature (+22%..+24% width, +12%..+13% height vs Tier 1, clamped cleanly in 128x128!)
    - Odin: Pure All-Father Radiant White-Platinum & Blazing Solar-Gold Battle Coat, Celestial Cyan-Gold Greaves & Halo Rim!
    - El Monstro: Thor Storm-God Celestial Gold-White Armor Vest, Blazing Solar-Cyan Tunic, Pure White-Lightning War-Axe Guitar!
    """
    src = Image.open(src_path).convert("RGBA")
    cols, rows = 5, 4
    cell_w, cell_h = 128, 128
    foot_y = 122
    out = Image.new("RGBA", (cols * cell_w, rows * cell_h), (0, 0, 0, 0))

    scale_x = 1.22 if hero == "odin" else 1.24
    scale_y = 1.12 if hero == "odin" else 1.13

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
                    # Olive coat -> Pure All-Father Radiant White-Platinum & Solar-Gold Armor Coat!
                    if gg > bb + 12 and rr > bb + 8 and abs(rr - gg) < 30 and gg < 175:
                        lum = (rr + gg) // 2
                        if lum > 95:
                            px[x, y] = (
                                255,
                                min(255, int(gg * 1.42 + 95)),
                                min(250, int(bb * 1.55 + 145)),
                                255,
                            )
                        else:
                            px[x, y] = (
                                min(255, int(rr * 1.65 + 70)),
                                min(230, int(gg * 1.25 + 48)),
                                max(40, int(bb * 0.65 + 22)),
                                255,
                            )
                    # Burnt orange shirt -> Blazing Celestial Diamond-Cyan & Gold Rune Tunic!
                    elif rr > 140 and gg > 55 and gg < 145 and bb < 80 and (rr - bb) > 75:
                        px[x, y] = (
                            min(255, int(gg * 1.2 + 80)),
                            250,
                            255,
                            255,
                        )
                    # Jeans -> Radiant Royal-Gold & White-Trimmed Valkyrie Greaves!
                    elif bb > rr + 10 and bb > 52 and y > int(sh * 0.45):
                        px[x, y] = (
                            min(255, int(bb * 1.42 + 65)),
                            min(220, int(gg * 1.25 + 45)),
                            max(36, int(rr * 0.72 + 24)),
                            255,
                        )
                    # Glasses/eyes -> blinding white-gold Asgardian divinity eyes!
                    elif y < int(sh * 0.28) and rr > 170 and gg > 185 and bb > 185:
                        px[x, y] = (255, 255, 195, 255)
                else:
                    # Protect natural warm muscular bronze skin tones completely!
                    is_skin = rr > 145 and gg > 80 and bb > 55 and rr > gg > bb and (rr - bb) < 120
                    if not is_skin:
                        # Crimson biker vest -> Blazing Celestial Solar-Gold & Platinum Thor Armor Vest!
                        if rr > 85 and rr > gg * 1.7 and rr > bb * 1.3 and gg < 80:
                            px[x, y] = (
                                255,
                                min(245, int(rr * 1.18 + 65)),
                                min(190, int(bb * 1.25 + 55)),
                                255,
                            )
                        # Olive tee -> Blazing Diamond-Cyan Storm-God Battle Tunic!
                        elif gg > bb + 10 and abs(rr - gg) < 28 and gg < 145:
                            px[x, y] = (
                                min(255, int(rr * 0.75 + 65)),
                                min(255, int(gg * 1.55 + 95)),
                                255,
                                255,
                            )
                        # Jeans -> Deep Asgardian Sapphire-Gold Greaves
                        elif bb > rr + 10 and bb > 52 and y > int(sh * 0.45):
                            px[x, y] = (
                                max(28, int(rr * 0.85)),
                                min(230, int(gg * 1.25 + 32)),
                                min(255, int(bb * 1.45 + 48)),
                                255,
                            )
                        # War-Axe Guitar -> Pure Blinding White-Gold Thor Lightning Axe!
                        elif bb > 130 and gg > 130 and rr > 100 and abs(rr - bb) < 60:
                            px[x, y] = (255, 252, 225, 255)
                        # Bright eye whites -> blinding white-cyan storm-god eyes!
                        elif y < int(sh * 0.26) and rr > 205 and gg > 205 and bb > 205:
                            px[x, y] = (210, 255, 255, 255)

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

        # Tier 5 Blazing Divine Gold / Diamond-Cyan Full-Silhouette Rim Highlight!
        rim_col = (255, 248, 150, 255) if hero == "odin" else (165, 252, 255, 255)
        rim_pts: list[tuple[int, int]] = []
        for y in range(1, int(nh * 0.9)):
            for x in range(1, nw - 1):
                if bpx[x, y][3] == 0:
                    continue
                if (
                    bpx[x, y - 1][3] == 0
                    or (x + 1 < nw and bpx[x + 1, y][3] == 0 and y < int(nh * 0.8))
                    or (x > 0 and bpx[x - 1, y][3] == 0 and y < int(nh * 0.72))
                ):
                    rr, gg, bb, _ = bpx[x, y]
                    if rr + gg + bb < 170:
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
    print(f"Wrote {out_path} ({out.size[0]}x{out.size[1]}, 19 Tier-5 frames)")


def main() -> None:
    # 1. TAPAS CHEF (~94px Catalan paella-pan brawler)
    chef = b.slice_grid(f"{BRAIN_DIR}/enemy_tapas_chef_1798758414049.jpg", 4, 2)
    s_chef = 94.0 / max(1, chef[0].height)
    chef_cells = [
        b.place_in_cell(chef[0], s_chef, 128, 128, 122),                # 0: idle guard w/ paella pan
        b.place_in_cell(chef[1], s_chef, 128, 128, 122),                # 1: walk_0
        b.place_in_cell(chef[2], s_chef, 128, 128, 122),                # 2: walk_1
        b.place_in_cell(chef[3], s_chef, 128, 128, 122),                # 3: windup
        b.place_in_cell(chef[4], s_chef, 128, 128, 122, "left_anchor"), # 4: sizzling paella smash!
        b.place_in_cell(chef[5], s_chef, 128, 128, 122),                # 5: hurt recoil
        b.place_in_cell(chef[6], s_chef, 128, 128, 122, "center", 2),   # 6: knocked down flat
        b.place_in_cell(chef[7], s_chef, 128, 128, 122),                # 7: getup
    ]
    b.build_atlas(chef_cells, f"{OUT_DIR}/tapas_chef_atlas.png", 128, 128)

    # 2. FLAMENCO DUELIST (~92px agile war-fan acrobat)
    flam = b.slice_grid(f"{BRAIN_DIR}/enemy_flamenco_duelist_1798758416955.jpg", 4, 2)
    s_flam = 92.0 / max(1, flam[0].height)
    flam_cells = [
        b.place_in_cell(flam[0], s_flam, 128, 128, 122),                # 0: poised guard w/ twin fans
        b.place_in_cell(flam[1], s_flam, 128, 128, 122),                # 1: stride_0
        b.place_in_cell(flam[2], s_flam, 128, 128, 122),                # 2: stride_1
        b.place_in_cell(flam[3], s_flam, 128, 128, 122),                # 3: windup
        b.place_in_cell(flam[4], s_flam, 128, 128, 122, "left_anchor"), # 4: twin war-fan cross slash!
        b.place_in_cell(flam[5], s_flam, 128, 128, 122),                # 5: hurt
        b.place_in_cell(flam[6], s_flam, 128, 128, 122, "center", 2),   # 6: knockdown
        b.place_in_cell(flam[7], s_flam, 128, 128, 122),                # 7: getup
    ]
    b.build_atlas(flam_cells, f"{OUT_DIR}/flamenco_duelist_atlas.png", 128, 128)

    # 3. GAUDI MOSAIC GOLEM (~106px tall trencadis ceramic guardian w/ breakable mosaic shield!)
    gol = b.slice_grid(f"{BRAIN_DIR}/enemy_mosaic_golem_1798758421721.jpg", 4, 2)
    s_gol = 106.0 / max(1, gol[0].height)
    gol_cells = [
        b.place_in_cell(gol[0], s_gol, 128, 128, 122),                # 0: shielded guard
        b.place_in_cell(gol[1], s_gol, 128, 128, 122),                # 1: march_0 (shielded)
        b.place_in_cell(gol[2], s_gol, 128, 128, 122),                # 2: march_1 (shielded)
        b.place_in_cell(gol[3], s_gol, 128, 128, 122),                # 3: unshielded angry mace stance
        b.place_in_cell(gol[4], s_gol, 128, 128, 122, "left_anchor"), # 4: mosaic shield-bash charge!
        b.place_in_cell(gol[5], s_gol, 128, 128, 122),                # 5: hurt
        b.place_in_cell(gol[6], s_gol, 128, 128, 122, "center", 2),   # 6: knockdown
        b.place_in_cell(gol[7], s_gol, 128, 128, 122),                # 7: battle roar
    ]
    b.build_atlas(gol_cells, f"{OUT_DIR}/mosaic_golem_atlas.png", 128, 128)

    # 4. FINAL BOSS: EL JEFE SUPREMO — THE GRAND BUREAUCRATIC MASTERMIND (160x160!)
    boss = b.slice_grid(f"{BRAIN_DIR}/boss_mastermind_1798758419539.jpg", 4, 2, strip_pale_pink=True)
    s_boss = 128.0 / max(1, boss[0].height)
    boss_cells = [
        b.place_in_cell(boss[0], s_boss, 160, 160, 152),                # 0: commanding regal idle
        b.place_in_cell(boss[1], s_boss, 160, 160, 152),                # 1: striding walk
        b.place_in_cell(boss[2], s_boss, 160, 160, 152),                # 2: overhead scepter windup
        b.place_in_cell(boss[3], s_boss, 160, 160, 152, "left_anchor"), # 3: golden scepter slam lunge!
        b.place_in_cell(boss[4], s_boss, 160, 160, 152, "left_anchor"), # 4: commanding beam/seal cast!
        b.place_in_cell(boss[5], s_boss, 160, 160, 152),                # 5: Phase 2 Ascended Golden Flame Roar!
        b.place_in_cell(boss[6], s_boss, 160, 160, 152),                # 6: hurt recoil
        b.place_in_cell(boss[7], s_boss, 160, 160, 152, "center", 2),   # 7: defeated kneeling collapse!
    ]
    b.build_atlas(boss_cells, f"{OUT_DIR}/mastermind_boss_atlas.png", 160, 160)

    # 5 & 6. TIER 5 ALTERED BEAST "FULL ASGARDIAN ASCENSION" HEROES (ALL 19 FRAMES!)
    forge_tier5_hero_atlas(f"{OUT_DIR}/odin_atlas.png", f"{OUT_DIR}/odin_tier5_atlas.png", "odin")
    forge_tier5_hero_atlas(f"{OUT_DIR}/ant_atlas.png", f"{OUT_DIR}/ant_tier5_atlas.png", "ant")


if __name__ == "__main__":
    main()
