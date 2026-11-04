# 💎 PRISM ECHO: Glass & Light

> *"Monument Valley tranquility meets Pink Floyd spectral geometry meets Rez synesthetic ecstasy."*

A hyper-minimalist, synesthetic optical laser refraction & crystal resonance game built with **Three.js** and procedural **Web Audio API** synthesis. Runs at buttery-smooth 60/120 FPS on any mobile or desktop WebGL browser with **zero external asset downloads**.

---

## 🎮 How to Play

```
      INCIDENT LASER BEAM (Pure Coherent White)
                     │
                     ▼
             ╭───────────────╮
             │  QUARTZ PRISM │  ◄── Touch & Rotate Dial
             ╰───────┬───────╯
                     │
   ┌───────┬─────────┼─────────┬───────┐
   ▼       ▼         ▼         ▼       ▼
 [RUBY] [TOPAZ]  [EMERALD] [SAPPHIRE] [AMETHYST]
 (Red)  (Yellow)  (Green)   (Blue)   (Violet)
 ( C4 )  ( E4 )   ( G4 )    ( A4 )   ( C5 )
```

- **Touch & Rotate**: Drag anywhere around the center of the screen to smoothly rotate the central optical flint quartz prism with gyroscopic inertia.
- **Snell's Law & Cauchy Dispersion**: The incident white beam separates into a continuous rainbow spectral fan:
  - 🔴 **Ruby** ($650\text{ nm}$ / $C_4$ — $261.63\text{ Hz}$)
  - 🟡 **Topaz** ($570\text{ nm}$ / $E_4$ — $329.63\text{ Hz}$)
  - 🟢 **Emerald** ($530\text{ nm}$ / $G_4$ — $392.00\text{ Hz}$)
  - 🔵 **Sapphire** ($450\text{ nm}$ / $A_4$ — $440.00\text{ Hz}$)
  - 🟣 **Amethyst** ($400\text{ nm}$ / $C_5$ — $523.25\text{ Hz}$)
- **Resonance & Shatter**: Aligning the matched spectral ray with a crystal excites its molecular matrix, sounding a singing quartz bowl that swells in harmonic overtones. At 100% charge, the crystal fractures into dozens of radiant tumbling shards with an acoustic snap!
- **Harmonic Chords**: Strike 2 or more crystals simultaneously to play consonant musical chords (**Perfect Fifth**, **Major Third**, **Octave**, **Light Triad**) for massive score multipliers.
- **Planar Silver Mirrors**: In later stages, reflect beams across the obsidian hall ($\theta_i = \theta_r$) to solve geometric optical puzzles.

---

## 🛠️ Technical & Audio Architecture

- **OLED Pure Black Aesthetics**: `#020204` background for contrast, volumetric laser beam glow, and translucent glass with Fresnel rim reflections.
- **100% Procedural Web Audio API Synthesis (`src/audio.js`)**:
  - Modal quartz singing bowl voice (fundamental + partials at $2.756 \times f_0$ and $5.404 \times f_0$ + dynamic rim friction LFO)
  - Glass shatter acoustic burst (high-pass noise snap + modal inharmonic ringing bells)
  - Micro-detent gyroscopic rotation click
  - Generative ambient drone ($65.41\text{ Hz}$ $C_2$ sub-bass + shimmer pad)
- **Zero Asset Dependencies**: Complete game footprint is $< 650\text{ KB}$ including Three.js.
- **PWA Ready**: Works offline and fullscreen on mobile devices.

---

## 🚀 Instant Quickstart

```bash
# Python 3
python3 -m http.server 8080

# Or Node http-server
npx http-server -p 8080
```

Open `http://localhost:8080` on your mobile phone or browser.

---

## 📄 License
MIT License. Created by [@markankamaransheogarat-sys](https://github.com/markankamaransheogarat-sys).
