# AquaRocket: Water Rocket Simulator

A physics-based water rocket flight simulator that runs entirely in the browser. It is a single HTML file with no build step and no dependencies. It is built around the 2.5 L PET soft-drink bottle sold in Nepal, flown nose-up with a nose cone and fins, but every dimension is editable.

Enter the bottle, nozzle, fill, fin and launch details. The simulator predicts apogee, speed, thrust, stability and the rest of the flight, then plays it back on a canvas.
<img width="942" height="475" alt="screenshot" src="https://github.com/user-attachments/assets/1d5b761b-d765-4861-b1fe-0f4aca2bbac3" />



## Features

- **Live results.** Every input change re-runs the full simulation and updates the results panel.
- **Flight playback.** Launch, pause, reset, a 0.1x to 4x speed control and a time scrubber. The camera follows the rocket, with altitude gridlines, ground distance ticks and a trail.
- **Rocket model.** The drawing shows the inverted bottle, nose cone, fins, water level, exhaust plume and CG/CP markers.
- **Data export.** Download the full time series as CSV, or the inputs, results and time series as JSON.
- **Day and night mode.** Follows your device setting, with a manual toggle.
- **Accessibility settings.** Text size, high contrast, reduced motion, a readable font, underlined links and larger tap targets. Choices are saved in local storage.
- **Single page.** Hero, simulator, privacy policy, accessibility statement and developer contact in one file.

## Quick start

1. Download `index.html` (the simulator file).
2. Open it in any modern browser.

There is nothing to install. To host it, upload the file to GitHub Pages, Netlify or any static host.

```bash
# optional: serve locally
python3 -m http.server 8000
# then open http://localhost:8000
```

## Inputs

| Group | Parameters |
|---|---|
| Bottle and nozzle | Volume, outer diameter, length, mass, nozzle inner diameter, discharge coefficient Cd |
| Fill | Water volume, gauge pressure, air and ground temperature, launch altitude, adiabatic index γ |
| Nose cone | Length, mass |
| Fins | Count, root chord, tip chord, span, sweep, gap from tail end, total mass |
| Aerodynamics | Subsonic body drag coefficient Cd0 |
| Launch | Angle from vertical, rail length, wind speed at 10 m |

The defaults describe a 2.5 L bottle with 0.9 L of water at 6 bar, launched at 1400 m altitude (Kathmandu). Use **Load Nepal 2.5 L bottle** to restore them.

## Outputs

- **Flight:** apogee (AGL and ASL), time to apogee, flight time, range, max speed, max Mach, max acceleration in g, rail exit speed, impact speed.
- **Propulsion:** initial absolute pressure, air mass, water burnout time, thrust end time, choked flow time, peak thrust, peak exit velocity, total impulse, specific impulse, minimum air temperature (adiabatic cooling), liftoff mass, thrust to weight.
- **Stability:** CG and CP positions, stability margin at launch and the minimum during flight (in calibers), rocket length, fineness ratio.
- **Warnings:** pressure above 8 bar, water volume above bottle volume, no liftoff, stability margin below 1 caliber.

### Export format

The CSV has one row per sample, with these columns:

`time_s, x_m, altitude_m, speed_mps, vertical_velocity_mps, pitch_from_vertical_rad, mach, thrust_N, tank_abs_pressure_Pa, water_volume_m3, mass_kg, cg_from_nose_m, air_temp_K, axial_accel_g, stability_margin_cal`

Samples are spaced 2 ms apart during thrust and 20 ms after. The JSON file adds the input parameters, the summary results and a column dictionary.

## Physics model

**Initialization.** The ideal gas law sets the starting state. The absolute pressure is gauge pressure plus the ambient pressure at the launch altitude, and the trapped air mass is `m = P0 (Vbottle − Vwater) / (R T0)`.

**Tank thermodynamics.** Air expands adiabatically: `P = P0 (ρ/ρ0)^γ` and `T = P / (ρ R)`. This produces the cooling during blowdown that is reported as the minimum air temperature.

**Water phase.** Incompressible flow through the nozzle, with a bottle-to-nozzle area correction:

```
v  = sqrt( 2 (P − Pa) / ( ρw (1 − (An/Ab)²) ) )
ṁ  = Cd ρw An v
F  = ṁ v
```

**Air-thrust phase.** After the water is gone, compressible nozzle flow takes over. The flow is choked when `Pa/P < (2/(γ+1))^(γ/(γ−1))` (about 0.528 for γ = 1.4). Below that ratio the flow is subsonic. Thrust is `F = ṁ ve + (Pe − Pa) An Cd`.

**Atmosphere.** US Standard Atmosphere 1976 up to 32 km (the layers below 11 km, 11 to 20 km and above 20 km). The temperature is offset so that sea-level ISA matches your entered ground temperature at the launch altitude.

**Aerodynamics.**
- Axial drag uses a Mach-dependent coefficient. It is constant at low speed, rises through the transonic range to about 1.9 times Cd0 near Mach 1.2, then decays.
- The normal force uses `CNα sin(α) |cos(α)|`, plus a cross-flow term at high angle of attack.
- The pitching moment acts about the changing CG, with aerodynamic damping.

**Stability.** Barrowman equations give the centre of pressure from the nose cone and fins. The CG moves as water leaves, and the moment of inertia is rebuilt each step from the nose, bottle, fins and remaining water.

**Motion.** 2D vector dynamics with position, velocity, pitch angle and pitch rate. The wind follows a power law with a 1/7 exponent referenced to 10 m. A launch rail holds the rocket's direction until the rail length is travelled.

**Integration.** Fourth-order Runge-Kutta, with a 0.5 ms step during thrust and 4 ms afterwards.

## Limitations

This is a good engineering estimate, not a certified flight prediction. Check it against real flights and tune Cd, Cd0 and the dry mass.

- No parachute or recovery system. The rocket falls ballistically.
- The wind is steady, horizontal and in one direction.
- Water is treated as incompressible, with no sloshing, and the bottle neck and shoulder are simplified as a cylinder for water height.
- There is no heat transfer to the bottle wall, no bottle expansion, and no pressure loss in a launch tube.
- Body drag is one coefficient, so nose cone shape and fin drag are not modelled separately.
- Gravity is constant, and touchdown is detected when the CG reaches the ground.

## Safety

Water rockets can injure people. Use eye protection, keep everyone well clear, never exceed the rated pressure of your bottle (the simulator warns above 8 bar), and never stand over a pressurized rocket.

## Project structure

```
.
├── index.html   # the whole app: HTML, CSS and JavaScript
└── README.md
```

The JavaScript is organized in this order: atmosphere, geometry and stability, simulation (`simulate`), results, drawing, playback controls, then theme, accessibility, export and navigation.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari. The page uses a `<canvas>`, `ResizeObserver`, `Blob` and `localStorage`.

## Privacy

All calculations run in your browser. The page has no accounts, cookies or analytics, and nothing you enter is sent to a server. Only theme and accessibility preferences are saved, in local storage.

## Contributing

Issues and pull requests are welcome. Useful next steps include a parachute phase, a launch tube model, a bottle-neck geometry model for water height, and comparison against measured flight data.

## Contact

Manish Raj Subedi: subedimanishraj@gmail.com

## License

Choose a license and add a `LICENSE` file. MIT is a common choice for a project like this.
