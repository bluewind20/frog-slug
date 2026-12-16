// Asset loader for FROG SLUG 8-Stage Campaign (Nano Banana 3 backgrounds & pixel sprites)

const ASSET_MANIFEST = {
  // Title & Stage 1 backgrounds
  titleKeyart: './assets/bg/title_keyart.webp',
  bgSkyFar: './assets/bg/bg_stage_sky_far.webp',
  bgMidground: './assets/bg/bg_stage_midground.webp',

  // Stages 2-8 Nano Banana 3 Biome Backgrounds (Far + Chroma-keyed Midground)
  bgS2Far: './assets/bg/bg_s2_desert_far.webp',
  bgS2Mid: './assets/bg/bg_s2_desert_mid.webp',
  bgS3Far: './assets/bg/bg_s3_oasis_far.webp',
  bgS3Mid: './assets/bg/bg_s3_oasis_mid.webp',
  bgS4Far: './assets/bg/bg_s4_cave_far.webp',
  bgS4Mid: './assets/bg/bg_s4_cave_mid.webp',
  bgS5Far: './assets/bg/bg_s5_ocean_far.webp',
  bgS5Mid: './assets/bg/bg_s5_ocean_mid.webp',
  bgS6Far: './assets/bg/bg_s6_deepsea_far.webp',
  bgS6Mid: './assets/bg/bg_s6_deepsea_mid.webp',
  bgS7Far: './assets/bg/bg_s7_sky_far.webp',
  bgS7Mid: './assets/bg/bg_s7_sky_mid.webp',
  bgS8Far: './assets/bg/bg_s8_space_far.webp',
  bgS8Mid: './assets/bg/bg_s8_space_mid.webp',

  // TA2b: Stage Segment & Frog Village Backgrounds (1280x720)
  bgS1BridgeFar: './assets/bg/bg_s1_bridge_far.webp',
  bgS2WormFar: './assets/bg/bg_s2_worm_far.webp',
  bgS2WormMid: './assets/bg/bg_s2_worm_mid.webp',
  bgS3RiverFar: './assets/bg/bg_s3_river_far.webp',
  bgS4MineFar: './assets/bg/bg_s4_mine_far.webp',
  bgS5StormFar: './assets/bg/bg_s5_storm_far.webp',
  bgS6WhaleFar: './assets/bg/bg_s6_whale_far.webp',
  bgS6WhaleMid: './assets/bg/bg_s6_whale_mid.webp',
  bgS7FreefallFar: './assets/bg/bg_s7_freefall_far.webp',
  bgS8StationFar: './assets/bg/bg_s8_station_far.webp',
  bgVillageRuinFar: './assets/bg/bg_village_ruin_far.webp',
  bgVillageRebuiltFar: './assets/bg/bg_village_rebuilt_far.webp',

  // Commando Frog hero frames (facing right)
  frogIdle: './assets/sprites/frog_0_idle.webp',
  itemPipeMouth: './assets/sprites/forms/item_pipe_mouth.webp',
  formFrozen0: './assets/sprites/forms/frozen_0.webp',
  formFrozen1: './assets/sprites/forms/frozen_1.webp',
  formFrozen2: './assets/sprites/forms/frozen_2.webp',
  formFrozen3: './assets/sprites/forms/frozen_3.webp',
  formTadpole0: './assets/sprites/forms/tadpole_0.webp',
  formTadpole1: './assets/sprites/forms/tadpole_1.webp',
  formTadpole2: './assets/sprites/forms/tadpole_2.webp',
  formTadpole3: './assets/sprites/forms/tadpole_3.webp',
  formBalloon0: './assets/sprites/forms/balloon_0.webp',
  formBalloon1: './assets/sprites/forms/balloon_1.webp',
  formBalloon2: './assets/sprites/forms/balloon_2.webp',
  formBalloon3: './assets/sprites/forms/balloon_3.webp',
  itemSwampGas: './assets/sprites/forms/item_swamp_gas.webp',
  itemGrowBug: './assets/sprites/forms/item_grow_bug.webp',
  itemIceShard: './assets/sprites/forms/item_ice_shard.webp',
  // W6-ART G1+G2 generated sprites (key = 'art2_' + file stem), replace code-drawn entities
  art2_atavism_puddle_0: './assets/sprites/art2/atavism_puddle_0.webp',
  art2_atavism_puddle_1: './assets/sprites/art2/atavism_puddle_1.webp',
  art2_boat: './assets/sprites/art2/boat.webp',
  art2_cart_0: './assets/sprites/art2/cart_0.webp',
  art2_cart_1: './assets/sprites/art2/cart_1.webp',
  art2_cart_2: './assets/sprites/art2/cart_2.webp',
  art2_cosmetic_beanie: './assets/sprites/art2/cosmetic_beanie.webp',
  art2_cosmetic_crowncap: './assets/sprites/art2/cosmetic_crowncap.webp',
  art2_frost_vent_0: './assets/sprites/art2/frost_vent_0.webp',
  art2_frost_vent_1: './assets/sprites/art2/frost_vent_1.webp',
  art2_ice_shell: './assets/sprites/art2/ice_shell.webp',
  art2_lily_pad_0: './assets/sprites/art2/lily_pad_0.webp',
  art2_lily_pad_1: './assets/sprites/art2/lily_pad_1.webp',
  art2_mud_pool: './assets/sprites/art2/mud_pool.webp',
  art2_parachute_0: './assets/sprites/art2/parachute_0.webp',
  art2_parachute_1: './assets/sprites/art2/parachute_1.webp',
  art2_pull_ring_0: './assets/sprites/art2/pull_ring_0.webp',
  art2_pull_ring_1: './assets/sprites/art2/pull_ring_1.webp',
  art2_rubble: './assets/sprites/art2/rubble.webp',
  art2_ship: './assets/sprites/art2/ship.webp',
  art2_shuttle_0: './assets/sprites/art2/shuttle_0.webp',
  art2_shuttle_1: './assets/sprites/art2/shuttle_1.webp',
  art2_sign_boat: './assets/sprites/art2/sign_boat.webp',
  art2_sign_bridge: './assets/sprites/art2/sign_bridge.webp',
  art2_sign_cloud: './assets/sprites/art2/sign_cloud.webp',
  art2_sign_gear: './assets/sprites/art2/sign_gear.webp',
  art2_sign_minecart: './assets/sprites/art2/sign_minecart.webp',
  art2_sign_plate: './assets/sprites/art2/sign_plate.webp',
  art2_sign_sub: './assets/sprites/art2/sign_sub.webp',
  art2_stand_antenna: './assets/sprites/art2/stand_antenna.webp',
  art2_stand_bridge: './assets/sprites/art2/stand_bridge.webp',
  art2_stand_coral: './assets/sprites/art2/stand_coral.webp',
  art2_stand_mast: './assets/sprites/art2/stand_mast.webp',
  art2_stand_ruin: './assets/sprites/art2/stand_ruin.webp',
  art2_stand_scrap: './assets/sprites/art2/stand_scrap.webp',
  art2_steam_valve_0: './assets/sprites/art2/steam_valve_0.webp',
  art2_steam_valve_1: './assets/sprites/art2/steam_valve_1.webp',
  art2_sub: './assets/sprites/art2/sub.webp',
  art2_tongue_anchor: './assets/sprites/art2/tongue_anchor.webp',
  art2_tower_cave: './assets/sprites/art2/tower_cave.webp',
  art2_tower_deepsea: './assets/sprites/art2/tower_deepsea.webp',
  art2_tower_desert: './assets/sprites/art2/tower_desert.webp',
  art2_tower_oasis: './assets/sprites/art2/tower_oasis.webp',
  art2_tower_ocean: './assets/sprites/art2/tower_ocean.webp',
  art2_tower_sky: './assets/sprites/art2/tower_sky.webp',
  art2_tower_space: './assets/sprites/art2/tower_space.webp',
  art2_tower_valley: './assets/sprites/art2/tower_valley.webp',
  art2_troop_truck_0: './assets/sprites/art2/troop_truck_0.webp',
  art2_troop_truck_1: './assets/sprites/art2/troop_truck_1.webp',
  art2_ufo: './assets/sprites/art2/ufo.webp',
  art2_ufo_wreck: './assets/sprites/art2/ufo_wreck.webp',
  art2_wall_cracked: './assets/sprites/art2/wall_cracked.webp',
  art2_wall_full: './assets/sprites/art2/wall_full.webp',
  art2_weak_core: './assets/sprites/art2/weak_core.webp',
  art2_wizard_goat_0: './assets/sprites/art2/wizard_goat_0.webp',
  art2_wizard_goat_1: './assets/sprites/art2/wizard_goat_1.webp',
  bgS7CabinFar: './assets/bg/bg_s7_cabin_far.webp',
  bgS5DeckStrip: './assets/bg/bg_s5_deck_strip.webp',
  bgZonePipeFar: './assets/bg/bg_zone_pipe_far.webp',
  bgZoneCrystalFar: './assets/bg/bg_zone_crystal_far.webp',
  bgZoneIcecaveFar: './assets/bg/bg_zone_icecave_far.webp',
  art2_cosmetic_crown: './assets/sprites/art2/cosmetic_crown.webp',
  art2_airship: './assets/sprites/art2/airship.webp',
  art2_airship_wreck: './assets/sprites/art2/airship_wreck.webp',
  art2_distant_airship: './assets/sprites/art2/distant_airship.webp',
  art2_wall_hull_full: './assets/sprites/art2/wall_hull_full.webp',
  art2_wall_hull_cracked: './assets/sprites/art2/wall_hull_cracked.webp',
  art2_wall_coral_full: './assets/sprites/art2/wall_coral_full.webp',
  art2_wall_coral_cracked: './assets/sprites/art2/wall_coral_cracked.webp',
  bgBoss6Whale: './assets/bg/boss6_whale.webp',
  // W6-ART3 Batch A + Batch B generated sprites & backgrounds (replaces remaining code-drawn entities & UI symbols)
  bgS5KeelFar: './assets/bg/bg_s5_keel_far.webp',
  bgS2TunnelFar: './assets/bg/bg_s2_tunnel_far.webp',
  art3_engine_core_0: './assets/sprites/art3/engine_core_0.webp',
  art3_engine_core_1: './assets/sprites/art3/engine_core_1.webp',
  art3_keel_charge: './assets/sprites/art3/keel_charge.webp',
  art3_laser_emitter_top: './assets/sprites/art3/laser_emitter_top.webp',
  art3_laser_emitter_bot: './assets/sprites/art3/laser_emitter_bot.webp',
  art3_deepsea_vent: './assets/sprites/art3/deepsea_vent.webp',
  art3_oasis_basin: './assets/sprites/art3/oasis_basin.webp',
  art3_quicksand_pit: './assets/sprites/art3/quicksand_pit.webp',
  art3_bubble_rock: './assets/sprites/art3/bubble_rock.webp',
  art3_baby_cage: './assets/sprites/art3/baby_cage.webp',
  art3_cave_thorn: './assets/sprites/art3/cave_thorn.webp',
  art3_plat_ice_deck: './assets/sprites/art3/plat_ice_deck.webp',
  art3_plat_ice_strut: './assets/sprites/art3/plat_ice_strut.webp',
  art3_cave_crack: './assets/sprites/art3/cave_crack.webp',
  art3_ice_wall_full: './assets/sprites/art3/ice_wall_full.webp',
  art3_ice_wall_broken: './assets/sprites/art3/ice_wall_broken.webp',
  art3_relic_tadpole: './assets/sprites/art3/relic_tadpole.webp',
  art3_relic_balloon: './assets/sprites/art3/relic_balloon.webp',
  art3_relic_frozen: './assets/sprites/art3/relic_frozen.webp',
  art3_current_exit: './assets/sprites/art3/current_exit.webp',
  art3_para_jetpack: './assets/sprites/art3/para_jetpack.webp',
  art3_para_bubble: './assets/sprites/art3/para_bubble.webp',
  art3_kraken_seg: './assets/sprites/art3/kraken_seg.webp',
  art3_worm_jaw_top: './assets/sprites/art3/worm_jaw_top.webp',
  art3_worm_jaw_bot: './assets/sprites/art3/worm_jaw_bot.webp',
  art3_airlock_door_l: './assets/sprites/art3/airlock_door_l.webp',
  art3_airlock_door_r: './assets/sprites/art3/airlock_door_r.webp',
  art3_hull_bumper: './assets/sprites/art3/hull_bumper.webp',
  art3_cosmetic_bandana: './assets/sprites/art3/cosmetic_bandana.webp',
  art3_goat_banner: './assets/sprites/art3/goat_banner.webp',
  art3_bg_bird_0: './assets/sprites/art3/bg_bird_0.webp',
  art3_bg_bird_1: './assets/sprites/art3/bg_bird_1.webp',
  art3_mine_post: './assets/sprites/art3/mine_post.webp',
  art3_mini_lily: './assets/sprites/art3/mini_lily.webp',
  art3_lever_stand: './assets/sprites/art3/lever_stand.webp',
  art3_sign_post: './assets/sprites/art3/sign_post.webp',
  art3_ui_char: './assets/sprites/art3/ui_char.webp',
  art3_ui_village: './assets/sprites/art3/ui_village.webp',
  art3_ui_daily: './assets/sprites/art3/ui_daily.webp',
  art3_ui_boss: './assets/sprites/art3/ui_boss.webp',
  art3_ui_endless: './assets/sprites/art3/ui_endless.webp',
  art3_ui_codex: './assets/sprites/art3/ui_codex.webp',
  art3_ui_arcade: './assets/sprites/art3/ui_arcade.webp',
  art3_ui_story: './assets/sprites/art3/ui_story.webp',
  art3_ui_heart_full: './assets/sprites/art3/ui_heart_full.webp',
  art3_ui_heart_empty: './assets/sprites/art3/ui_heart_empty.webp',
  art3_ui_go_arrow: './assets/sprites/art3/ui_go_arrow.webp',
  art3_ui_warn: './assets/sprites/art3/ui_warn.webp',
  art3_ui_doused: './assets/sprites/art3/ui_doused.webp',
  art3_ui_lock: './assets/sprites/art3/ui_lock.webp',
  art3_ui_star_on: './assets/sprites/art3/ui_star_on.webp',
  art3_ui_star_off: './assets/sprites/art3/ui_star_off.webp',
  art3_relic_valley: './assets/sprites/art3/relic_valley.webp',
  art3_relic_desert: './assets/sprites/art3/relic_desert.webp',
  art3_relic_oasis: './assets/sprites/art3/relic_oasis.webp',
  art3_relic_cave: './assets/sprites/art3/relic_cave.webp',
  art3_relic_ocean: './assets/sprites/art3/relic_ocean.webp',
  art3_relic_deepsea: './assets/sprites/art3/relic_deepsea.webp',
  art3_relic_sky: './assets/sprites/art3/relic_sky.webp',
  art3_relic_space: './assets/sprites/art3/relic_space.webp',
  vfx3_acid_0: './assets/sprites/vfx3/acid_0.webp',
  vfx3_acid_1: './assets/sprites/vfx3/acid_1.webp',
  vfx3_acid_2: './assets/sprites/vfx3/acid_2.webp',
  vfx3_acid_3: './assets/sprites/vfx3/acid_3.webp',
  vfx3_cloud_0: './assets/sprites/vfx3/cloud_0.webp',
  vfx3_cloud_1: './assets/sprites/vfx3/cloud_1.webp',
  vfx3_cloud_2: './assets/sprites/vfx3/cloud_2.webp',
  vfx3_fusion_0: './assets/sprites/vfx3/fusion_0.webp',
  vfx3_fusion_1: './assets/sprites/vfx3/fusion_1.webp',
  vfx3_fusion_2: './assets/sprites/vfx3/fusion_2.webp',
  vfx3_fusion_3: './assets/sprites/vfx3/fusion_3.webp',
  vfx3_geyser_0: './assets/sprites/vfx3/geyser_0.webp',
  vfx3_geyser_1: './assets/sprites/vfx3/geyser_1.webp',
  vfx3_geyser_2: './assets/sprites/vfx3/geyser_2.webp',
  vfx3_geyser_3: './assets/sprites/vfx3/geyser_3.webp',
  vfx3_geyser_4: './assets/sprites/vfx3/geyser_4.webp',
  vfx3_geyser_5: './assets/sprites/vfx3/geyser_5.webp',
  vfx3_magma_0: './assets/sprites/vfx3/magma_0.webp',
  vfx3_magma_1: './assets/sprites/vfx3/magma_1.webp',
  vfx3_magma_2: './assets/sprites/vfx3/magma_2.webp',
  vfx3_magma_3: './assets/sprites/vfx3/magma_3.webp',
  vfx3_magma_4: './assets/sprites/vfx3/magma_4.webp',
  vfx3_magma_5: './assets/sprites/vfx3/magma_5.webp',
  vfx3_muzzle_0: './assets/sprites/vfx3/muzzle_0.webp',
  vfx3_muzzle_1: './assets/sprites/vfx3/muzzle_1.webp',
  vfx3_muzzle_2: './assets/sprites/vfx3/muzzle_2.webp',
  vfx3_muzzle_3: './assets/sprites/vfx3/muzzle_3.webp',
  vfx3_shield_0: './assets/sprites/vfx3/shield_0.webp',
  vfx3_shield_1: './assets/sprites/vfx3/shield_1.webp',
  vfx3_shield_2: './assets/sprites/vfx3/shield_2.webp',
  vfx3_shield_3: './assets/sprites/vfx3/shield_3.webp',
  vfx3_updraft_0: './assets/sprites/vfx3/updraft_0.webp',
  vfx3_updraft_1: './assets/sprites/vfx3/updraft_1.webp',
  vfx3_updraft_2: './assets/sprites/vfx3/updraft_2.webp',
  vfx3_updraft_3: './assets/sprites/vfx3/updraft_3.webp',
  vfx3_vortex_0: './assets/sprites/vfx3/vortex_0.webp',
  vfx3_vortex_1: './assets/sprites/vfx3/vortex_1.webp',
  vfx3_vortex_2: './assets/sprites/vfx3/vortex_2.webp',
  vfx3_vortex_3: './assets/sprites/vfx3/vortex_3.webp',

  // W6-M4 S1: protagonist animation frames (4 characters x 30 frames)
  fa_classic_run0: './assets/sprites/frog_anim/classic_run_0.webp',
  fa_classic_run1: './assets/sprites/frog_anim/classic_run_1.webp',
  fa_classic_run2: './assets/sprites/frog_anim/classic_run_2.webp',
  fa_classic_run3: './assets/sprites/frog_anim/classic_run_3.webp',
  fa_classic_run4: './assets/sprites/frog_anim/classic_run_4.webp',
  fa_classic_run5: './assets/sprites/frog_anim/classic_run_5.webp',
  fa_classic_run6: './assets/sprites/frog_anim/classic_run_6.webp',
  fa_classic_run7: './assets/sprites/frog_anim/classic_run_7.webp',
  fa_classic_shoot0: './assets/sprites/frog_anim/classic_shoot_0.webp',
  fa_classic_shoot1: './assets/sprites/frog_anim/classic_shoot_1.webp',
  fa_classic_shoot2: './assets/sprites/frog_anim/classic_shoot_2.webp',
  fa_classic_shootup0: './assets/sprites/frog_anim/classic_shootup_0.webp',
  fa_classic_shootup1: './assets/sprites/frog_anim/classic_shootup_1.webp',
  fa_classic_shootup2: './assets/sprites/frog_anim/classic_shootup_2.webp',
  fa_classic_shootdown0: './assets/sprites/frog_anim/classic_shootdown_0.webp',
  fa_classic_shootdown1: './assets/sprites/frog_anim/classic_shootdown_1.webp',
  fa_classic_throw0: './assets/sprites/frog_anim/classic_throw_0.webp',
  fa_classic_throw1: './assets/sprites/frog_anim/classic_throw_1.webp',
  fa_classic_throw2: './assets/sprites/frog_anim/classic_throw_2.webp',
  fa_classic_throw3: './assets/sprites/frog_anim/classic_throw_3.webp',
  fa_classic_hurt0: './assets/sprites/frog_anim/classic_hurt_0.webp',
  fa_classic_hurt1: './assets/sprites/frog_anim/classic_hurt_1.webp',
  fa_classic_death0: './assets/sprites/frog_anim/classic_death_0.webp',
  fa_classic_death1: './assets/sprites/frog_anim/classic_death_1.webp',
  fa_classic_death2: './assets/sprites/frog_anim/classic_death_2.webp',
  fa_classic_death3: './assets/sprites/frog_anim/classic_death_3.webp',
  fa_classic_death4: './assets/sprites/frog_anim/classic_death_4.webp',
  fa_classic_death5: './assets/sprites/frog_anim/classic_death_5.webp',
  fa_classic_land0: './assets/sprites/frog_anim/classic_land_0.webp',
  fa_classic_land1: './assets/sprites/frog_anim/classic_land_1.webp',
  fa_red_run0: './assets/sprites/frog_anim/red_run_0.webp',
  fa_red_run1: './assets/sprites/frog_anim/red_run_1.webp',
  fa_red_run2: './assets/sprites/frog_anim/red_run_2.webp',
  fa_red_run3: './assets/sprites/frog_anim/red_run_3.webp',
  fa_red_run4: './assets/sprites/frog_anim/red_run_4.webp',
  fa_red_run5: './assets/sprites/frog_anim/red_run_5.webp',
  fa_red_run6: './assets/sprites/frog_anim/red_run_6.webp',
  fa_red_run7: './assets/sprites/frog_anim/red_run_7.webp',
  fa_red_shoot0: './assets/sprites/frog_anim/red_shoot_0.webp',
  fa_red_shoot1: './assets/sprites/frog_anim/red_shoot_1.webp',
  fa_red_shoot2: './assets/sprites/frog_anim/red_shoot_2.webp',
  fa_red_shootup0: './assets/sprites/frog_anim/red_shootup_0.webp',
  fa_red_shootup1: './assets/sprites/frog_anim/red_shootup_1.webp',
  fa_red_shootup2: './assets/sprites/frog_anim/red_shootup_2.webp',
  fa_red_shootdown0: './assets/sprites/frog_anim/red_shootdown_0.webp',
  fa_red_shootdown1: './assets/sprites/frog_anim/red_shootdown_1.webp',
  fa_red_throw0: './assets/sprites/frog_anim/red_throw_0.webp',
  fa_red_throw1: './assets/sprites/frog_anim/red_throw_1.webp',
  fa_red_throw2: './assets/sprites/frog_anim/red_throw_2.webp',
  fa_red_throw3: './assets/sprites/frog_anim/red_throw_3.webp',
  fa_red_hurt0: './assets/sprites/frog_anim/red_hurt_0.webp',
  fa_red_hurt1: './assets/sprites/frog_anim/red_hurt_1.webp',
  fa_red_death0: './assets/sprites/frog_anim/red_death_0.webp',
  fa_red_death1: './assets/sprites/frog_anim/red_death_1.webp',
  fa_red_death2: './assets/sprites/frog_anim/red_death_2.webp',
  fa_red_death3: './assets/sprites/frog_anim/red_death_3.webp',
  fa_red_death4: './assets/sprites/frog_anim/red_death_4.webp',
  fa_red_death5: './assets/sprites/frog_anim/red_death_5.webp',
  fa_red_land0: './assets/sprites/frog_anim/red_land_0.webp',
  fa_red_land1: './assets/sprites/frog_anim/red_land_1.webp',
  fa_bull_run0: './assets/sprites/frog_anim/bull_run_0.webp',
  fa_bull_run1: './assets/sprites/frog_anim/bull_run_1.webp',
  fa_bull_run2: './assets/sprites/frog_anim/bull_run_2.webp',
  fa_bull_run3: './assets/sprites/frog_anim/bull_run_3.webp',
  fa_bull_run4: './assets/sprites/frog_anim/bull_run_4.webp',
  fa_bull_run5: './assets/sprites/frog_anim/bull_run_5.webp',
  fa_bull_run6: './assets/sprites/frog_anim/bull_run_6.webp',
  fa_bull_run7: './assets/sprites/frog_anim/bull_run_7.webp',
  fa_bull_shoot0: './assets/sprites/frog_anim/bull_shoot_0.webp',
  fa_bull_shoot1: './assets/sprites/frog_anim/bull_shoot_1.webp',
  fa_bull_shoot2: './assets/sprites/frog_anim/bull_shoot_2.webp',
  fa_bull_shootup0: './assets/sprites/frog_anim/bull_shootup_0.webp',
  fa_bull_shootup1: './assets/sprites/frog_anim/bull_shootup_1.webp',
  fa_bull_shootup2: './assets/sprites/frog_anim/bull_shootup_2.webp',
  fa_bull_shootdown0: './assets/sprites/frog_anim/bull_shootdown_0.webp',
  fa_bull_shootdown1: './assets/sprites/frog_anim/bull_shootdown_1.webp',
  fa_bull_throw0: './assets/sprites/frog_anim/bull_throw_0.webp',
  fa_bull_throw1: './assets/sprites/frog_anim/bull_throw_1.webp',
  fa_bull_throw2: './assets/sprites/frog_anim/bull_throw_2.webp',
  fa_bull_throw3: './assets/sprites/frog_anim/bull_throw_3.webp',
  fa_bull_hurt0: './assets/sprites/frog_anim/bull_hurt_0.webp',
  fa_bull_hurt1: './assets/sprites/frog_anim/bull_hurt_1.webp',
  fa_bull_death0: './assets/sprites/frog_anim/bull_death_0.webp',
  fa_bull_death1: './assets/sprites/frog_anim/bull_death_1.webp',
  fa_bull_death2: './assets/sprites/frog_anim/bull_death_2.webp',
  fa_bull_death3: './assets/sprites/frog_anim/bull_death_3.webp',
  fa_bull_death4: './assets/sprites/frog_anim/bull_death_4.webp',
  fa_bull_death5: './assets/sprites/frog_anim/bull_death_5.webp',
  fa_bull_land0: './assets/sprites/frog_anim/bull_land_0.webp',
  fa_bull_land1: './assets/sprites/frog_anim/bull_land_1.webp',
  fa_tree_run0: './assets/sprites/frog_anim/tree_run_0.webp',
  fa_tree_run1: './assets/sprites/frog_anim/tree_run_1.webp',
  fa_tree_run2: './assets/sprites/frog_anim/tree_run_2.webp',
  fa_tree_run3: './assets/sprites/frog_anim/tree_run_3.webp',
  fa_tree_run4: './assets/sprites/frog_anim/tree_run_4.webp',
  fa_tree_run5: './assets/sprites/frog_anim/tree_run_5.webp',
  fa_tree_run6: './assets/sprites/frog_anim/tree_run_6.webp',
  fa_tree_run7: './assets/sprites/frog_anim/tree_run_7.webp',
  fa_tree_shoot0: './assets/sprites/frog_anim/tree_shoot_0.webp',
  fa_tree_shoot1: './assets/sprites/frog_anim/tree_shoot_1.webp',
  fa_tree_shoot2: './assets/sprites/frog_anim/tree_shoot_2.webp',
  fa_tree_shootup0: './assets/sprites/frog_anim/tree_shootup_0.webp',
  fa_tree_shootup1: './assets/sprites/frog_anim/tree_shootup_1.webp',
  fa_tree_shootup2: './assets/sprites/frog_anim/tree_shootup_2.webp',
  fa_tree_shootdown0: './assets/sprites/frog_anim/tree_shootdown_0.webp',
  fa_tree_shootdown1: './assets/sprites/frog_anim/tree_shootdown_1.webp',
  fa_tree_throw0: './assets/sprites/frog_anim/tree_throw_0.webp',
  fa_tree_throw1: './assets/sprites/frog_anim/tree_throw_1.webp',
  fa_tree_throw2: './assets/sprites/frog_anim/tree_throw_2.webp',
  fa_tree_throw3: './assets/sprites/frog_anim/tree_throw_3.webp',
  fa_tree_hurt0: './assets/sprites/frog_anim/tree_hurt_0.webp',
  fa_tree_hurt1: './assets/sprites/frog_anim/tree_hurt_1.webp',
  fa_tree_death0: './assets/sprites/frog_anim/tree_death_0.webp',
  fa_tree_death1: './assets/sprites/frog_anim/tree_death_1.webp',
  fa_tree_death2: './assets/sprites/frog_anim/tree_death_2.webp',
  fa_tree_death3: './assets/sprites/frog_anim/tree_death_3.webp',
  fa_tree_death4: './assets/sprites/frog_anim/tree_death_4.webp',
  fa_tree_death5: './assets/sprites/frog_anim/tree_death_5.webp',
  fa_tree_land0: './assets/sprites/frog_anim/tree_land_0.webp',
  fa_tree_land1: './assets/sprites/frog_anim/tree_land_1.webp',
  frogRun1: './assets/sprites/frog_1_run1.webp',
  frogRun2: './assets/sprites/frog_2_run2.webp',
  frogRun3: './assets/sprites/frog_3_run3.webp',
  frogJump: './assets/sprites/frog_4_jump.webp',
  frogCrouch: './assets/sprites/frog_5_crouch.webp',
  frogThrow: './assets/sprites/frog_6_throw.webp',
  frogVictory: './assets/sprites/frog_7_victory.webp',

  // Goat Rebel Army classic frames (facing left)
  goatIdle: './assets/sprites/goat_0_idle.webp',
  goatWalk1: './assets/sprites/goat_1_walk1.webp',
  goatWalk2: './assets/sprites/goat_2_walk2.webp',
  goatShoot: './assets/sprites/goat_3_shoot.webp',
  goatCharge1: './assets/sprites/goat_4_charge1.webp',
  goatCharge2: './assets/sprites/goat_5_charge2.webp',
  goatBazooka: './assets/sprites/goat_6_bazooka.webp',
  goatKO: './assets/sprites/goat_7_ko.webp',

  // 8 New Biome Enemy Archetypes (facing left)
  enemyShield: './assets/sprites/enemy_shield.webp',
  enemyPyro: './assets/sprites/enemy_pyro.webp',
  enemyTurret: './assets/sprites/enemy_turret.webp',
  enemyDiver: './assets/sprites/enemy_diver.webp',
  enemyJet: './assets/sprites/enemy_jet.webp',
  enemyAstro: './assets/sprites/enemy_astro.webp',
  enemyUfo: './assets/sprites/enemy_ufo.webp',
  enemyMech: './assets/sprites/enemy_mech.webp',

  // Stage 1 Boss (Iron Ram Mech)
  bossIdle: './assets/sprites/boss_0_idle.webp',
  bossFire: './assets/sprites/boss_1_fire.webp',
  bossDamaged: './assets/sprites/boss_2_damaged.webp',
  bossWreck: './assets/sprites/boss_3_wreck.webp',

  // Stages 2-8 Unique Biome Bosses
  bossDesert: './assets/sprites/boss_desert.webp',
  bossOasis: './assets/sprites/boss_oasis.webp',
  bossCave: './assets/sprites/boss_cave.webp',
  bossOcean: './assets/sprites/boss_ocean.webp',
  bossDeepsea: './assets/sprites/boss_deepsea.webp',
  bossSky: './assets/sprites/boss_sky.webp',
  bossSpace1: './assets/sprites/boss_space1.webp',
  bossSpace2: './assets/sprites/boss_space2.webp',

  // Vehicles (Land Tank, Aqua Sub, Sky/Astro Jet)
  slugIdle: './assets/sprites/prop_0_slug_idle.webp',
  slugFire: './assets/sprites/prop_1_slug_fire.webp',
  subIdle: './assets/sprites/sub_idle.webp',
  subFire: './assets/sprites/sub_fire.webp',
  jetIdle: './assets/sprites/jet_idle.webp',
  jetFire: './assets/sprites/jet_fire.webp',

  // POW, Crates, Weapons & Equipment Pickups (T12: 7 original weapon badges upgraded to TA1 lily/tadpole icons; originals backed up in assets/_orig/)
  powFrog: './assets/sprites/prop_2_pow.webp',
  crate: './assets/sprites/prop_3_crate.webp',
  badgeH: './assets/sprites/icon_w_h.webp',
  badgeS: './assets/sprites/icon_w_s.webp',
  badgeR: './assets/sprites/icon_w_r.webp',
  badgeL: './assets/sprites/icon_w_l.webp',
  badgeF: './assets/sprites/icon_w_f.webp',
  badgeC: './assets/sprites/icon_w_c.webp',
  badgeG: './assets/sprites/icon_w_g.webp',
  medkit: './assets/sprites/prop_7_medkit.webp',
  equipShield: './assets/sprites/equip_shield.webp',
  equipJetpack: './assets/sprites/equip_jetpack.webp',
  equipOverdrive: './assets/sprites/equip_overdrive.webp',

  // TA1: Frog Tongue (A1) & Body Abilities (E1)
  frogTongue: './assets/sprites/frog_8_tongue.webp',
  frogCheeks: './assets/sprites/frog_9_cheeks.webp',
  frogSpit: './assets/sprites/frog_10_spit.webp',
  frogSwing: './assets/sprites/frog_11_swing.webp',
  frogCharge: './assets/sprites/frog_12_charge.webp',
  frogSlam: './assets/sprites/frog_13_slam.webp',
  frogWall: './assets/sprites/frog_14_wall.webp',
  frogSwim: './assets/sprites/frog_15_swim.webp',
  frogCroak: './assets/sprites/frog_16_croak.webp',
  frogCamo: './assets/sprites/frog_17_camo.webp',

  // TA1: Goat Personality Poses (A2)
  goatStuck: './assets/sprites/goat_8_stuck.webp',
  goatEat: './assets/sprites/goat_9_eat.webp',
  goatSurrender: './assets/sprites/goat_10_surrender.webp',
  goatFlee: './assets/sprites/goat_11_flee.webp',
  goatCharred: './assets/sprites/goat_12_charred.webp',
  goatFrizz: './assets/sprites/goat_13_frizz.webp',

  // W6-M4 S2: death variants + idle props (m4)
  m4_burp_bubble: './assets/sprites/m4/burp_bubble.webp',
  m4_campfire_0: './assets/sprites/m4/campfire_0.webp',
  m4_campfire_1: './assets/sprites/m4/campfire_1.webp',
  m4_chess_table: './assets/sprites/m4/chess_table.webp',
  m4_goat_burn_0: './assets/sprites/m4/goat_burn_0.webp',
  m4_goat_burn_1: './assets/sprites/m4/goat_burn_1.webp',
  m4_goat_chess: './assets/sprites/m4/goat_chess.webp',
  m4_goat_helmet: './assets/sprites/m4/goat_helmet.webp',
  m4_goat_knockback: './assets/sprites/m4/goat_knockback.webp',
  m4_goat_mirror: './assets/sprites/m4/goat_mirror.webp',
  m4_goat_sleep_0: './assets/sprites/m4/goat_sleep_0.webp',
  m4_goat_sleep_1: './assets/sprites/m4/goat_sleep_1.webp',
  m4_goat_startle: './assets/sprites/m4/goat_startle.webp',
  m4_goat_warm: './assets/sprites/m4/goat_warm.webp',
  m4_goat_xray: './assets/sprites/m4/goat_xray.webp',
  m4_mirror_stand: './assets/sprites/m4/mirror_stand.webp',
  m4_stool: './assets/sprites/m4/stool.webp',
  m4_tin_mug: './assets/sprites/m4/tin_mug.webp',
  m7_beetle_drill: './assets/sprites/m7/beetle_drill.webp',
  m7_beetle_drive: './assets/sprites/m7/beetle_drive.webp',
  m7_beetle_emerge: './assets/sprites/m7/beetle_emerge.webp',
  m7_beetle_fire: './assets/sprites/m7/beetle_fire.webp',
  m7_beetle_idle: './assets/sprites/m7/beetle_idle.webp',
  m7_dragonfly_dive: './assets/sprites/m7/dragonfly_dive.webp',
  m7_dragonfly_fire: './assets/sprites/m7/dragonfly_fire.webp',
  m7_dragonfly_hover_0: './assets/sprites/m7/dragonfly_hover_0.webp',
  m7_dragonfly_hover_1: './assets/sprites/m7/dragonfly_hover_1.webp',
  m7_fx_dive_0: './assets/sprites/m7/fx_dive_0.webp',
  m7_fx_dive_1: './assets/sprites/m7/fx_dive_1.webp',
  m7_fx_mound_0: './assets/sprites/m7/fx_mound_0.webp',
  m7_fx_mound_1: './assets/sprites/m7/fx_mound_1.webp',
  m7_fx_quake_0: './assets/sprites/m7/fx_quake_0.webp',
  m7_fx_quake_1: './assets/sprites/m7/fx_quake_1.webp',
  m7_fx_sandburst_0: './assets/sprites/m7/fx_sandburst_0.webp',
  m7_fx_sandburst_1: './assets/sprites/m7/fx_sandburst_1.webp',
  m7_fx_sandburst_2: './assets/sprites/m7/fx_sandburst_2.webp',
  m7_fx_splash_0: './assets/sprites/m7/fx_splash_0.webp',
  m7_fx_splash_1: './assets/sprites/m7/fx_splash_1.webp',
  m7_fx_splash_2: './assets/sprites/m7/fx_splash_2.webp',
  m7_grasshopper_charge: './assets/sprites/m7/grasshopper_charge.webp',
  m7_grasshopper_fire: './assets/sprites/m7/grasshopper_fire.webp',
  m7_grasshopper_idle: './assets/sprites/m7/grasshopper_idle.webp',
  m7_grasshopper_jump: './assets/sprites/m7/grasshopper_jump.webp',
  m7_grasshopper_walk: './assets/sprites/m7/grasshopper_walk.webp',
  m7_prop_dirt_wall_cracked: './assets/sprites/m7/prop_dirt_wall_cracked.webp',
  m7_prop_dirt_wall_full: './assets/sprites/m7/prop_dirt_wall_full.webp',
  m7_strider_cruise_0: './assets/sprites/m7/strider_cruise_0.webp',
  m7_strider_cruise_1: './assets/sprites/m7/strider_cruise_1.webp',
  m7_strider_fire: './assets/sprites/m7/strider_fire.webp',
  m7_strider_splash: './assets/sprites/m7/strider_splash.webp',
  m7_zone_cliff_hole: './assets/sprites/m7/zone_cliff_hole.webp',
  m7_zone_soft_dune: './assets/sprites/m7/zone_soft_dune.webp',
  m7_zone_cliff_pillar: './assets/sprites/m7/zone_cliff_pillar.webp',
  m7_zone_soft_dune_v2: './assets/sprites/m7/zone_soft_dune_v2.webp',
  m7_zone_exit_shaft: './assets/sprites/m7/zone_exit_shaft.webp',

  // TA1: Medals & Tadpole Coin (A3)
  medalRescue: './assets/sprites/medal_rescue.webp',
  medalNodmg: './assets/sprites/medal_nodmg.webp',
  medalSpeed: './assets/sprites/medal_speed.webp',
  medalNoaim: './assets/sprites/medal_noaim.webp',
  medalSpecial: './assets/sprites/medal_special.webp',
  medalLocked: './assets/sprites/medal_locked.webp',
  coinTadpole: './assets/sprites/coin_tadpole.webp',

  // TA1: Original Weapon Lily/Tadpole Icons & Fusion Weapon Icons (D2)
  iconWH: './assets/sprites/icon_w_h.webp',
  iconWS: './assets/sprites/icon_w_s.webp',
  iconWR: './assets/sprites/icon_w_r.webp',
  iconWL: './assets/sprites/icon_w_l.webp',
  iconWF: './assets/sprites/icon_w_f.webp',
  iconWC: './assets/sprites/icon_w_c.webp',
  iconWG: './assets/sprites/icon_w_g.webp',
  iconFFS: './assets/sprites/icon_f_fs.webp',
  iconFLC: './assets/sprites/icon_f_lc.webp',
  iconFGR: './assets/sprites/icon_f_gr.webp',
  iconFHC: './assets/sprites/icon_f_hc.webp',

  // TA1: Enemy Animation Frames (A4: shield, pyro, turret, diver, jet, astro; ufo/mech fallback to code anim)
  enemyShield1: './assets/sprites/enemy_shield_1.webp',
  enemyShield2: './assets/sprites/enemy_shield_2.webp',
  enemyShield3: './assets/sprites/enemy_shield_3.webp',
  enemyShield4: './assets/sprites/enemy_shield_4.webp',
  enemyPyro1: './assets/sprites/enemy_pyro_1.webp',
  enemyPyro2: './assets/sprites/enemy_pyro_2.webp',
  enemyPyro3: './assets/sprites/enemy_pyro_3.webp',
  enemyPyro4: './assets/sprites/enemy_pyro_4.webp',
  enemyTurret1: './assets/sprites/enemy_turret_1.webp',
  enemyTurret2: './assets/sprites/enemy_turret_2.webp',
  enemyTurret3: './assets/sprites/enemy_turret_3.webp',
  enemyTurret4: './assets/sprites/enemy_turret_4.webp',
  enemyDiver1: './assets/sprites/enemy_diver_1.webp',
  enemyDiver2: './assets/sprites/enemy_diver_2.webp',
  enemyDiver3: './assets/sprites/enemy_diver_3.webp',
  enemyDiver4: './assets/sprites/enemy_diver_4.webp',
  enemyJet1: './assets/sprites/enemy_jet_1.webp',
  enemyJet2: './assets/sprites/enemy_jet_2.webp',
  enemyJet3: './assets/sprites/enemy_jet_3.webp',
  enemyJet4: './assets/sprites/enemy_jet_4.webp',
  enemyAstro1: './assets/sprites/enemy_astro_1.webp',
  enemyAstro2: './assets/sprites/enemy_astro_2.webp',
  enemyAstro3: './assets/sprites/enemy_astro_3.webp',
  enemyAstro4: './assets/sprites/enemy_astro_4.webp',

  // TA2a: G4d Backfill (ufo & mech 4-frame animation)
  enemyUfo1: './assets/sprites/enemy_ufo_1.webp',
  enemyUfo2: './assets/sprites/enemy_ufo_2.webp',
  enemyUfo3: './assets/sprites/enemy_ufo_3.webp',
  enemyUfo4: './assets/sprites/enemy_ufo_4.webp',
  enemyMech1: './assets/sprites/enemy_mech_1.webp',
  enemyMech2: './assets/sprites/enemy_mech_2.webp',
  enemyMech3: './assets/sprites/enemy_mech_3.webp',
  enemyMech4: './assets/sprites/enemy_mech_4.webp',

  // W6-M9 S0b: boss part debris + intro props
  m9_debris_valley_0: './assets/sprites/m9/debris_valley_0.webp',
  m9_debris_valley_1: './assets/sprites/m9/debris_valley_1.webp',
  m9_debris_desert_0: './assets/sprites/m9/debris_desert_0.webp',
  m9_debris_desert_1: './assets/sprites/m9/debris_desert_1.webp',
  m9_debris_oasis_0: './assets/sprites/m9/debris_oasis_0.webp',
  m9_debris_oasis_1: './assets/sprites/m9/debris_oasis_1.webp',
  m9_debris_cave_0: './assets/sprites/m9/debris_cave_0.webp',
  m9_debris_cave_1: './assets/sprites/m9/debris_cave_1.webp',
  m9_debris_ocean_0: './assets/sprites/m9/debris_ocean_0.webp',
  m9_debris_ocean_1: './assets/sprites/m9/debris_ocean_1.webp',
  m9_debris_deepsea_0: './assets/sprites/m9/debris_deepsea_0.webp',
  m9_debris_deepsea_1: './assets/sprites/m9/debris_deepsea_1.webp',
  m9_debris_sky_0: './assets/sprites/m9/debris_sky_0.webp',
  m9_debris_sky_1: './assets/sprites/m9/debris_sky_1.webp',
  m9_debris_space_0: './assets/sprites/m9/debris_space_0.webp',
  m9_debris_space_1: './assets/sprites/m9/debris_space_1.webp',
  m9_gate_valley_full: './assets/sprites/m9/gate_valley_full.webp',
  m9_gate_valley_broken: './assets/sprites/m9/gate_valley_broken.webp',
  m9_gate_cave_full: './assets/sprites/m9/gate_cave_full.webp',
  m9_gate_cave_cracked: './assets/sprites/m9/gate_cave_cracked.webp',
  m9_gate_cave_broken: './assets/sprites/m9/gate_cave_broken.webp',
  m9_intro_crater: './assets/sprites/m9/intro_crater.webp',
  m9_intro_cloud_burst: './assets/sprites/m9/intro_cloud_burst.webp',
  m9_intro_abyss_shadow: './assets/sprites/m9/intro_abyss_shadow.webp',

  // TA2a: G5a~G5d All 8 Bosses x 3 Phases (facing left)
  bossValleyP1: './assets/sprites/boss_valley_p1.webp',
  bossValleyP2: './assets/sprites/boss_valley_p2.webp',
  bossValleyP2a: './assets/sprites/boss_valley_p2a.webp',
  bossValleyP2b: './assets/sprites/boss_valley_p2b.webp',
  bossValleyP3: './assets/sprites/boss_valley_p3m9.webp',
  bossDesertP1: './assets/sprites/boss_desert_p1.webp',
  bossDesertP2: './assets/sprites/boss_desert_p2.webp',
  bossDesertP2a: './assets/sprites/boss_desert_p2a.webp',
  bossDesertP2b: './assets/sprites/boss_desert_p2b.webp',
  bossDesertP3: './assets/sprites/boss_desert_p3m9.webp',
  bossOasisP1: './assets/sprites/boss_oasis_p1.webp',
  bossOasisP2: './assets/sprites/boss_oasis_p2.webp',
  bossOasisP2a: './assets/sprites/boss_oasis_p2a.webp',
  bossOasisP2b: './assets/sprites/boss_oasis_p2b.webp',
  bossOasisP3: './assets/sprites/boss_oasis_p3m9.webp',
  bossCaveP1: './assets/sprites/boss_cave_p1.webp',
  bossCaveP2: './assets/sprites/boss_cave_p2.webp',
  bossCaveP2a: './assets/sprites/boss_cave_p2a.webp',
  bossCaveP2b: './assets/sprites/boss_cave_p2b.webp',
  bossCaveP3: './assets/sprites/boss_cave_p3m9.webp',
  bossOceanP1: './assets/sprites/boss_ocean_p1.webp',
  bossOceanP2: './assets/sprites/boss_ocean_p2.webp',
  bossOceanP2a: './assets/sprites/boss_ocean_p2a.webp',
  bossOceanP2b: './assets/sprites/boss_ocean_p2b.webp',
  bossOceanP3: './assets/sprites/boss_ocean_p3m9.webp',
  bossDeepseaP1: './assets/sprites/boss_deepsea_p1.webp',
  bossDeepseaP2: './assets/sprites/boss_deepsea_p2.webp',
  bossDeepseaP2a: './assets/sprites/boss_deepsea_p2a.webp',
  bossDeepseaP2b: './assets/sprites/boss_deepsea_p2b.webp',
  bossDeepseaP3: './assets/sprites/boss_deepsea_p3m9.webp',
  bossSkyP1: './assets/sprites/boss_sky_p1.webp',
  bossSkyP2: './assets/sprites/boss_sky_p2.webp',
  bossSkyP2a: './assets/sprites/boss_sky_p2a.webp',
  bossSkyP2b: './assets/sprites/boss_sky_p2b.webp',
  bossSkyP3: './assets/sprites/boss_sky_p3m9.webp',
  bossSpaceP1: './assets/sprites/boss_space_p1.webp',
  bossSpaceP2: './assets/sprites/boss_space_p2.webp',
  bossSpaceP2a: './assets/sprites/boss_space_p2a.webp',
  bossSpaceP2b: './assets/sprites/boss_space_p2b.webp',
  bossSpaceP3: './assets/sprites/boss_space_p3.webp',

  // TA2a: G6a Stage Interactive Props
  propSandwormHead: './assets/sprites/prop_sandworm_head.webp',
  propGiantLily: './assets/sprites/prop_giant_lily.webp',
  propMinecart: './assets/sprites/prop_minecart.webp',
  propBridgeDebris: './assets/sprites/prop_bridge_debris.webp',
  propStalactite: './assets/sprites/prop_stalactite.webp',
  propBarrel: './assets/sprites/prop_barrel.webp',
  propSeaMine: './assets/sprites/prop_sea_mine.webp',
  propBridgePillar: './assets/sprites/prop_bridge_pillar.webp',

  // TA2a: G6b Small & Floating Stage Props
  propFirefly1: './assets/sprites/prop_firefly_1.webp',
  propFirefly2: './assets/sprites/prop_firefly_2.webp',
  propMeteor1: './assets/sprites/prop_meteor_1.webp',
  propMeteor2: './assets/sprites/prop_meteor_2.webp',
  propMeteor3: './assets/sprites/prop_meteor_3.webp',
  propAnchorHook: './assets/sprites/prop_anchor_hook.webp',
  propQuicksandSign: './assets/sprites/prop_quicksand_sign.webp',
  propInkSplat: './assets/sprites/prop_ink_splat.webp',

  // TA2a: G7a~G7b Frog Village Buildings (6 buildings x 3 levels)
  villageSmith1: './assets/sprites/village_smith_1.webp',
  villageSmith2: './assets/sprites/village_smith_2.webp',
  villageSmith3: './assets/sprites/village_smith_3.webp',
  villageTailor1: './assets/sprites/village_tailor_1.webp',
  villageTailor2: './assets/sprites/village_tailor_2.webp',
  villageTailor3: './assets/sprites/village_tailor_3.webp',
  villageDojo1: './assets/sprites/village_dojo_1.webp',
  villageDojo2: './assets/sprites/village_dojo_2.webp',
  villageDojo3: './assets/sprites/village_dojo_3.webp',
  villageRadio1: './assets/sprites/village_radio_1.webp',
  villageRadio2: './assets/sprites/village_radio_2.webp',
  villageRadio3: './assets/sprites/village_radio_3.webp',
  villageSupply1: './assets/sprites/village_supply_1.webp',
  villageSupply2: './assets/sprites/village_supply_2.webp',
  villageSupply3: './assets/sprites/village_supply_3.webp',
  villageGuard1: './assets/sprites/village_guard_1.webp',
  villageGuard2: './assets/sprites/village_guard_2.webp',
  villageGuard3: './assets/sprites/village_guard_3.webp',

  // TA3: Playable Characters (Red Poison Dart Frog, Heavy Bullfrog, Agile Tree Frog — 24 frames)
  frogRedIdle: './assets/sprites/frog_red_0_idle.webp',
  frogRedRun1: './assets/sprites/frog_red_1_run1.webp',
  frogRedRun2: './assets/sprites/frog_red_2_run2.webp',
  frogRedRun3: './assets/sprites/frog_red_3_run3.webp',
  frogRedJump: './assets/sprites/frog_red_4_jump.webp',
  frogRedCrouch: './assets/sprites/frog_red_5_crouch.webp',
  frogRedThrow: './assets/sprites/frog_red_6_throw.webp',
  frogRedVictory: './assets/sprites/frog_red_7_victory.webp',

  frogBullIdle: './assets/sprites/frog_bull_0_idle.webp',
  frogBullRun1: './assets/sprites/frog_bull_1_run1.webp',
  frogBullRun2: './assets/sprites/frog_bull_2_run2.webp',
  frogBullRun3: './assets/sprites/frog_bull_3_run3.webp',
  frogBullJump: './assets/sprites/frog_bull_4_jump.webp',
  frogBullCrouch: './assets/sprites/frog_bull_5_crouch.webp',
  frogBullThrow: './assets/sprites/frog_bull_6_throw.webp',
  frogBullVictory: './assets/sprites/frog_bull_7_victory.webp',

  frogTreeIdle: './assets/sprites/frog_tree_0_idle.webp',
  frogTreeRun1: './assets/sprites/frog_tree_1_run1.webp',
  frogTreeRun2: './assets/sprites/frog_tree_2_run2.webp',
  frogTreeRun3: './assets/sprites/frog_tree_3_run3.webp',
  frogTreeJump: './assets/sprites/frog_tree_4_jump.webp',
  frogTreeCrouch: './assets/sprites/frog_tree_5_crouch.webp',
  frogTreeThrow: './assets/sprites/frog_tree_6_throw.webp',
  frogTreeVictory: './assets/sprites/frog_tree_7_victory.webp',

  // W3-M3 + W7: Full 8-Stage Opening & Ending 4-Panel Comic Cutscenes (Yueyue & Xinxin Sisters Arc)
  comicIntro1: './assets/comics/comic_intro_1.webp',
  comicIntro2: './assets/comics/comic_intro_2.webp',
  comicIntro3: './assets/comics/comic_intro_3.webp',
  comicIntro4: './assets/comics/comic_intro_4.webp',
  comicS1Outro1: './assets/comics/comic_s1_outro_1.webp',
  comicS1Outro2: './assets/comics/comic_s1_outro_2.webp',
  comicS1Outro3: './assets/comics/comic_s1_outro_3.webp',
  comicS1Outro4: './assets/comics/comic_s1_outro_4.webp',
  comicS2Intro1: './assets/comics/comic_s2_intro_1.webp',
  comicS2Intro2: './assets/comics/comic_s2_intro_2.webp',
  comicS2Intro3: './assets/comics/comic_s2_intro_3.webp',
  comicS2Intro4: './assets/comics/comic_s2_intro_4.webp',
  comicS2Outro1: './assets/comics/comic_s2_outro_1.webp',
  comicS2Outro2: './assets/comics/comic_s2_outro_2.webp',
  comicS2Outro3: './assets/comics/comic_s2_outro_3.webp',
  comicS2Outro4: './assets/comics/comic_s2_outro_4.webp',
  comicS3Intro1: './assets/comics/comic_s3_intro_1.webp',
  comicS3Intro2: './assets/comics/comic_s3_intro_2.webp',
  comicS3Intro3: './assets/comics/comic_s3_intro_3.webp',
  comicS3Intro4: './assets/comics/comic_s3_intro_4.webp',
  comicS3Outro1: './assets/comics/comic_s3_outro_1.webp',
  comicS3Outro2: './assets/comics/comic_s3_outro_2.webp',
  comicS3Outro3: './assets/comics/comic_s3_outro_3.webp',
  comicS3Outro4: './assets/comics/comic_s3_outro_4.webp',
  comicS4Intro1: './assets/comics/comic_s4_intro_1.webp',
  comicS4Intro2: './assets/comics/comic_s4_intro_2.webp',
  comicS4Intro3: './assets/comics/comic_s4_intro_3.webp',
  comicS4Intro4: './assets/comics/comic_s4_intro_4.webp',
  comicMid1: './assets/comics/comic_mid_1.webp',
  comicMid2: './assets/comics/comic_mid_2.webp',
  comicMid3: './assets/comics/comic_mid_3.webp',
  comicMid4: './assets/comics/comic_mid_4.webp',
  comicS5Intro1: './assets/comics/comic_s5_intro_1.webp',
  comicS5Intro2: './assets/comics/comic_s5_intro_2.webp',
  comicS5Intro3: './assets/comics/comic_s5_intro_3.webp',
  comicS5Intro4: './assets/comics/comic_s5_intro_4.webp',
  comicS5Outro1: './assets/comics/comic_s5_outro_1.webp',
  comicS5Outro2: './assets/comics/comic_s5_outro_2.webp',
  comicS5Outro3: './assets/comics/comic_s5_outro_3.webp',
  comicS5Outro4: './assets/comics/comic_s5_outro_4.webp',
  comicS6Intro1: './assets/comics/comic_s6_intro_1.webp',
  comicS6Intro2: './assets/comics/comic_s6_intro_2.webp',
  comicS6Intro3: './assets/comics/comic_s6_intro_3.webp',
  comicS6Intro4: './assets/comics/comic_s6_intro_4.webp',
  comicS6Outro1: './assets/comics/comic_s6_outro_1.webp',
  comicS6Outro2: './assets/comics/comic_s6_outro_2.webp',
  comicS6Outro3: './assets/comics/comic_s6_outro_3.webp',
  comicS6Outro4: './assets/comics/comic_s6_outro_4.webp',
  comicS7Intro1: './assets/comics/comic_s7_intro_1.webp',
  comicS7Intro2: './assets/comics/comic_s7_intro_2.webp',
  comicS7Intro3: './assets/comics/comic_s7_intro_3.webp',
  comicS7Intro4: './assets/comics/comic_s7_intro_4.webp',
  comicS7Outro1: './assets/comics/comic_s7_outro_1.webp',
  comicS7Outro2: './assets/comics/comic_s7_outro_2.webp',
  comicS7Outro3: './assets/comics/comic_s7_outro_3.webp',
  comicS7Outro4: './assets/comics/comic_s7_outro_4.webp',
  comicS8Intro1: './assets/comics/comic_s8_intro_1.webp',
  comicS8Intro2: './assets/comics/comic_s8_intro_2.webp',
  comicS8Intro3: './assets/comics/comic_s8_intro_3.webp',
  comicS8Intro4: './assets/comics/comic_s8_intro_4.webp',
  comicVictory1: './assets/comics/comic_victory_1.webp',
  comicVictory2: './assets/comics/comic_victory_2.webp',
  comicVictory3: './assets/comics/comic_victory_3.webp',
  comicVictory4: './assets/comics/comic_victory_4.webp',
  comicPeace1: './assets/comics/comic_peace_1.webp',
  comicPeace2: './assets/comics/comic_peace_2.webp',
  comicPeace3: './assets/comics/comic_peace_3.webp',
  comicPeace4: './assets/comics/comic_peace_4.webp',

  // NB3 Upgrade: Grandpa Frog POW 6-Frame Rescue Animation + 8 High-Frequency Scene Props
  powTied1: './assets/sprites/pow_tied_1.webp',
  powTied2: './assets/sprites/pow_tied_2.webp',
  powUntie: './assets/sprites/pow_untie.webp',
  powSalute: './assets/sprites/pow_salute.webp',
  powRun1: './assets/sprites/pow_run_1.webp',
  powRun2: './assets/sprites/pow_run_2.webp',
  propVillageGate: './assets/sprites/prop_village_gate.webp',
  propCoverWall: './assets/sprites/prop_cover_wall.webp',
  propSecretWall: './assets/sprites/prop_secret_wall.webp',
  propBonePlatform: './assets/sprites/prop_bone_platform.webp',
  propVictoryMonument: './assets/sprites/prop_victory_monument.webp',
  propSignNofrog: './assets/sprites/prop_sign_nofrog.webp',
  propPosterEmpire: './assets/sprites/prop_poster_empire.webp',
  propEmperorTv: './assets/sprites/prop_emperor_tv.webp',

  // Multi-Biome Pixel Platforms & Truss Pillars (Replaces flat fillRect scaffolding across all 8 stages)
  platWoodDeck: './assets/sprites/plat_wood_deck.webp',
  platWoodStrut: './assets/sprites/plat_wood_strut.webp',
  platStoneDeck: './assets/sprites/plat_stone_deck.webp',
  platStoneStrut: './assets/sprites/plat_stone_strut.webp',
  platSteelDeck: './assets/sprites/plat_steel_deck.webp',
  platSteelStrut: './assets/sprites/plat_steel_strut.webp',
  platCrystalDeck: './assets/sprites/plat_crystal_deck.webp',
  platSpaceDeck: './assets/sprites/plat_space_deck.webp',

  // Polish Redo: Stage Mechanics, Boss Weakpoints & Projectiles (Replaces all remaining procedural shapes)
  propStomachWall1: './assets/sprites/prop_stomach_wall_1.webp',
  propStomachWall2: './assets/sprites/prop_stomach_wall_2.webp',
  propParachute: './assets/sprites/prop_parachute.webp',
  propGliderCanopy: './assets/sprites/prop_glider_canopy.webp',
  propBossTentacle: './assets/sprites/prop_boss_tentacle.webp',
  propBossEngine: './assets/sprites/prop_boss_engine.webp',
  propMineRail: './assets/sprites/prop_mine_rail.webp',
  propBombPickup: './assets/sprites/prop_bomb_pickup.webp',
  projGrenade: './assets/sprites/proj_grenade.webp',
  projCannonShell: './assets/sprites/proj_cannon_shell.webp',
  projRocketPlayer: './assets/sprites/proj_rocket_player.webp',
  projRocketEnemy: './assets/sprites/proj_rocket_enemy.webp',
  projMortarBomb: './assets/sprites/proj_mortar_bomb.webp',
  projHarpoon: './assets/sprites/proj_harpoon.webp',
  projVenomStinger: './assets/sprites/proj_venom_stinger.webp',
  projGoatBall: './assets/sprites/proj_goat_ball.webp',
};

// W6-S8a: hand-painted pixel explosion sequences (key: fx<ID>_<NN>)
export const FX_SEQ = { FXS: 8, FXM: 8, FXL: 12, FXXL: 12, FXSMOKE: 8, FXDEBRIS: 8 };
for (const [id, n] of Object.entries(FX_SEQ)) {
  for (let i = 1; i <= n; i++) {
    const nn = String(i).padStart(2, '0');
    ASSET_MANIFEST[`fx${id}_${nn}`] = `./assets/sprites/fx/${id}_${nn}.webp`;
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

// P4: on touch devices big images are loaded as pre-scaled "@m" variants (see build_web.py) to cut decoded memory.
// Logical size is preserved: img.width/height are overridden and drawImage is wrapped to rescale source/dest.
let _mobilePatched = false;
function patchDrawImageForMobile() {
  if (_mobilePatched) return;
  _mobilePatched = true;
  const orig = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img, a, b, c, d, e, f, g, h) {
    if (img && img._kx) {
      const kx = img._kx, ky = img._ky;
      switch (arguments.length) {
        case 3: return orig.call(this, img, a, b, img.width, img.height);
        case 9: return orig.call(this, img, a * kx, b * ky, c * kx, d * ky, e, f, g, h);
      }
    }
    return orig.apply(this, arguments);
  };
}

// Single source of truth: does this device load the "@m" image set? (index.html reads it via window.useMobileAssets to pick the SW precache set)
export function useMobileAssets() {
  if (typeof navigator === 'undefined') return false;
  // low-memory devices (Chrome only exposes deviceMemory), or a device where the perfGovernor already hit its lowest tier
  if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) return true;
  try { if (localStorage.getItem('frogslug.lowperf') === '1') return true; } catch (_) { /* ignore */ }
  return false;
}

if (typeof window !== 'undefined') window.useMobileAssets = useMobileAssets;

// Large non-initial stage backgrounds, village backdrops & comic panels are loaded lazily on demand
// (cuts ~110+ MiB of decoded RGBA from startup while keeping Title, M1 & all gameplay sprites instant).
const STAGE_LAZY_BG_KEYS = [
  [], // Stage 0 (Valley): eager
  ['bgS2Far', 'bgS2Mid', 'bgS2WormFar', 'bgS2WormMid', 'bgS2TunnelFar'],
  ['bgS3Far', 'bgS3Mid', 'bgS3RiverFar', 'bgZonePipeFar'],
  ['bgS4Far', 'bgS4Mid', 'bgS4MineFar', 'bgZoneCrystalFar'],
  ['bgS5Far', 'bgS5Mid', 'bgS5StormFar', 'bgS5DeckStrip', 'bgS5KeelFar'],
  ['bgS6Far', 'bgS6Mid', 'bgS6WhaleFar', 'bgS6WhaleMid', 'bgBoss6Whale', 'bgZoneIcecaveFar'],
  ['bgS7Far', 'bgS7Mid', 'bgS7FreefallFar', 'bgS7CabinFar'],
  ['bgS8Far', 'bgS8Mid', 'bgS8StationFar'],
];
const VILLAGE_LAZY_BG_KEYS = ['bgVillageRuinFar', 'bgVillageRebuiltFar'];
const LAZY_ASSET_KEYS = new Set([
  ...STAGE_LAZY_BG_KEYS.flat(),
  ...VILLAGE_LAZY_BG_KEYS,
  ...Object.keys(ASSET_MANIFEST).filter((k) => k.startsWith('comic')),
]);

export async function loadAllAssets(onProgress) {
  const loaded = Object.create(null);
  const urlPromises = new Map();
  let mobileMap = null;
  const lowMem = useMobileAssets();
  if (lowMem && window.SW_DIST === true) { // dist build only (dev root has no @m variants)
    try {
      const r = await fetch('./assets/mobile_scale.json');
      if (r.ok) mobileMap = await r.json();
    } catch (_) { /* dev build: no variants */ }
    if (mobileMap) patchDrawImageForMobile();
  }

  function loadResolved(src) {
    let p = urlPromises.get(src);
    if (p) return p;
    const logical = mobileMap && mobileMap[src];
    // @m 失败（例如 SW 按原图包预缓存后设备才被标 lowperf，离线时 @m 不在缓存里）→ 退回原图；
    // _kx/_ky 按实际像素算，原图得到 1.0，绘制仍正确。
    p = (logical
      ? loadImage(src.replace(/\.webp$/, '@m.webp')).catch(() => loadImage(src))
      : loadImage(src)
    ).then((img) => {
      if (logical && !img._logicalPatched) {
        img._logicalPatched = true;
        img._kx = img.naturalWidth / logical[0];
        img._ky = img.naturalHeight / logical[1];
        Object.defineProperty(img, 'width', { value: logical[0] });
        Object.defineProperty(img, 'height', { value: logical[1] });
      }
      return img;
    });
    urlPromises.set(src, p);
    return p;
  }

  function ensureKey(key) {
    if (loaded[key]) return Promise.resolve(loaded[key]);
    const src = ASSET_MANIFEST[key];
    if (!src) return Promise.resolve(null);
    return loadResolved(src)
      .then((img) => {
        loaded[key] = img;
        return img;
      })
      .catch(() => null);
  }

  const eagerEntries = Object.entries(ASSET_MANIFEST).filter(([key]) => !LAZY_ASSET_KEYS.has(key));
  let count = 0;
  let cursor = 0;
  const CONCURRENCY = 16;
  const worker = async () => {
    while (cursor < eagerEntries.length) {
      const [key, src] = eagerEntries[cursor++];
      const img = await loadResolved(src);
      loaded[key] = img;
      count += 1;
      if (onProgress) onProgress(count / eagerEntries.length, key);
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, eagerEntries.length) }, worker));

  const imagesProxy = new Proxy(loaded, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop === 'string' && prop in ASSET_MANIFEST) {
        ensureKey(prop);
        return null;
      }
      return target[prop];
    },
  });

  function preloadKeys(keys) {
    if (!Array.isArray(keys)) return Promise.resolve([]);
    return Promise.all(keys.map((k) => ensureKey(k)));
  }

  function preloadStage(stageIndex, { prefetchNext = false } = {}) {
    const cur = STAGE_LAZY_BG_KEYS[stageIndex] || [];
    const next = prefetchNext ? (STAGE_LAZY_BG_KEYS[stageIndex + 1] || []) : [];
    if (lowMem) {
      // On low-memory devices, release decoded lazy BGs from distant stages to cap RAM across 8-stage runs
      const keep = new Set([...cur, ...next]);
      for (let i = 1; i < STAGE_LAZY_BG_KEYS.length; i++) {
        for (const k of STAGE_LAZY_BG_KEYS[i]) {
          if (!keep.has(k) && loaded[k]) {
            const src = ASSET_MANIFEST[k];
            delete loaded[k];
            if (src) urlPromises.delete(src);
          }
        }
      }
    }
    return preloadKeys(cur.concat(next));
  }

  function preloadVillage() {
    return preloadKeys(VILLAGE_LAZY_BG_KEYS);
  }

  // Lazy-generated white-flash silhouette cache for crisp hit-flash feedback on ANY sprite
  const flashCache = Object.create(null);

  function getFlash(key) {
    if (typeof key !== 'string') return null;
    if (flashCache[key]) return flashCache[key];
    const img = loaded[key];
    if (!img) return null;
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255, 250, 225, 0.82)';
    g.fillRect(0, 0, c.width, c.height);
    flashCache[key] = c;
    return c;
  }

  const flashProxy = new Proxy(flashCache, {
    get(_target, prop) {
      if (typeof prop === 'string') {
        return getFlash(prop) || imagesProxy[prop] || null;
      }
      return undefined;
    },
  });

  return {
    images: imagesProxy,
    flash: flashProxy,
    getFlash,
    preloadKeys,
    preloadStage,
    preloadVillage,
  };
}
