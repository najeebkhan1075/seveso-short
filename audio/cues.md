# Seveso Disaster - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,338,762 samples = 69.558 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 3.3 LU, max momentary -7.9 LUFS, max short-term -12.0 LUFS
- Stems: voice -13.4 LUFS, music -24.2 LUFS, sfx -34.9 LUFS (voice gain +8.16 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 6.08 dB, active (>0.1 dB) on 18.38 % of samples, >0.5 dB on 9.03 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.2 LUFS
  Loudness range:
    LRA:         3.3 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.9 LUFS
    LRA high:  -12.6 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-4.20 | -11.9 | -21.4 | -37.6 | -21.3 | 9.4 | 7.6 | 1.0 |
| setting | 4.20-14.28 | -13.4 | -24.0 | -30.0 | -23.2 | 9.8 | 9.0 | 4.9 |
| action | 14.28-24.39 | -12.5 | -22.5 | -37.6 | -22.4 | 9.9 | 8.8 | 3.2 |
| loss (dropout) | 24.39-39.14 | -13.5 | -48.5 | -36.3 | -36.3 | 22.8 | 22.7 | 16.6 |
| return | 39.14-49.51 | -14.2 | -26.2 | -37.4 | -25.9 | 11.7 | 10.4 | 6.4 |
| bowl | 49.51-60.13 | -13.5 | -24.9 | -34.3 | -24.5 | 11.0 | 9.9 | 4.9 |
| consequence | 60.13-64.28 | -17.2 | -27.7 | -37.8 | -27.3 | 10.1 | 10.1 | 4.8 |
| callback | 64.28-69.56 | -14.1 | -25.4 | -37.9 | -25.2 | 11.1 | 9.4 | 6.1 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -12.6, setting -10.3, action -10.1, return -11.1, bowl -11.5, consequence -14.8, callback -12.7, dropout -10.1.

Rides (music only, dB): 4.05-4.55 s -3.0, 64.55-65.05 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare under the white cloud |
| 4.30 | 129 | setting: light march for quiet Seveso, full band at the plant |
| 14.40 | 432 | action marches: reactor heat and runaway pressure rising |
| 24.39 | 732 | DEAD STOP on disc burst - music silent through cloud, leaves and clinic, respectful |
| 39.25 | 1178 | warm return: pad + vibes as scientists identify the dioxin |
| 49.65 | 1490 | analogy: music-box theme over the picnic blanket |
| 55.35 | 1660 | consequence: soft march + whistlers for cleanup, oak park and the Seveso Directive |
| 64.40 | 1932 | callback: oak park today, relaxed swung version, vibes, walking pizzicato bass, brushes |
| 68.90 | 2067 | final Bb chord on 'safety must come before silence', rings out to the end |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.4 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_town (bed, integrated) | Italian town air: breeze, birds, gardens (hook-setting-plant) | -29 | -29.0 | -42.4 | +0.00 |
| 2 | 0.920 | 27.6 | church_bell | distant church bell under the white cloud (hook) | -10 | -16.0 | -29.4 | +0.00 |
| 3 | 4.201 | 126.0 | town_murmur | quiet Saturday murmur in Seveso | -10 | -16.0 | -29.4 | +0.00 |
| 4 | 9.347 | 280.4 | plant_clank | ICMESA plant: tank clank + rattle | -7 | -13.0 | -26.4 | +0.00 |
| 5 | 15.805 | 474.1 | reactor_hiss | reactor leftover heat: rising hiss | -8 | -14.0 | -27.4 | +0.00 |
| 6 | 22.965 | 689.0 | street_murmur | lunchtime streets: hushed worried murmur | -13 | -19.0 | -32.4 | +0.00 |
| 7 | 24.390 | 731.7 | amb_quiet (bed, integrated) | low vent rumble through cloud, leaves and clinic (respectful) | -26 | -26.0 | -39.4 | +0.00 |
| 8 | 24.390 | 731.7 | disc_burst | safety disc bursts: metal pop + deep thud, cloud vents | -9 | -15.0 | -28.4 | +0.00 |
| 9 | 35.421 | 1062.6 | clinic_steps | clinic: soft steps, gentle care | -13 | -19.0 | -32.4 | +0.00 |
| 10 | 35.971 | 1079.1 | clinic_step | clinic step 2/3 | -13 | -19.0 | -32.4 | +0.20 |
| 11 | 36.521 | 1095.6 | clinic_step | clinic step 3/3 | -13 | -19.0 | -32.4 | +0.00 |
| 12 | 39.136 | 1174.1 | amb_town2 (bed, integrated) | town air returns: lab, zones, picnic, cleanup, oaks | -30 | -30.0 | -43.4 | +0.00 |
| 13 | 39.136 | 1174.1 | lab_tap | scientists at the lab bench: tap + steps | -9 | -15.0 | -28.4 | +0.00 |
| 14 | 41.339 | 1240.2 | flask_clink | lab flasks: glass clink as zones are drawn | -10 | -16.0 | -29.4 | +0.00 |
| 15 | 46.338 | 1390.1 | bus_rumble | evacuation bus: low rumble + soft clank | -9 | -15.0 | -28.4 | +0.00 |
| 16 | 49.513 | 1485.4 | dust_hiss | invisible dust settles on the picnic blanket: breathy hiss | -11 | -17.0 | -30.4 | +0.00 |
| 17 | 52.003 | 1560.1 | blanket_soft | blanket settles: soft thud | -10 | -16.0 | -29.4 | +0.00 |
| 18 | 55.199 | 1656.0 | cleanup_dig | excavator digs contaminated soil: rumble + rattle | -6 | -12.0 | -25.4 | +0.00 |
| 19 | 60.129 | 1803.9 | directive_steps | officials: steps + clipboard tap, Seveso Directive | -12 | -18.0 | -31.4 | +0.00 |
| 20 | 61.538 | 1846.1 | directive_chime | Seveso Directive: quiet brass chimes | -11 | -17.0 | -30.4 | +0.00 |
| 21 | 64.276 | 1928.3 | park_steps | oak park today: quiet steps on grass | -16 | -22.0 | -35.4 | +0.00 |
| 22 | 65.076 | 1952.3 | park_step | park step 2/3 | -16 | -22.0 | -35.4 | +0.20 |
| 23 | 65.876 | 1976.3 | park_step | park step 3/3 | -16 | -22.0 | -35.4 | +0.00 |
| 24 | 68.658 | 2059.7 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.4 | +0.30 |
