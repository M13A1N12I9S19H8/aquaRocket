# Case Study: AquaRocket, a Water Rocket Simulator for Every Classroom

Manish Raj Subedi · Former-Robotics educator, Beyond Apogee · December 2026

## Summary

Water rockets are one of the best ways to teach Newton’s laws, gas behavior and aerodynamics. They are also hard to run: a safe launcher has to be built before a single bottle can fly. I built AquaRocket, a browser-based water rocket simulator, so that any student can run the experiment without hardware. It is one HTML file that opens on a phone or laptop, uses the real physics of a pressurized bottle, and predicts apogee, thrust, speed and stability from the numbers the student enters.

## Background

I taught robotics at Beyond Apogee, and water rockets were a regular part of our classes. Students enjoyed them, and the bottles themselves cost almost nothing. The 2.5 L soft-drink bottle sold in Nepal is a ready-made pressure vessel, and a nose cone and a set of fins turn it into a rocket.

The launcher was the problem. A water rocket needs a pressure-rated launch mechanism: a nozzle seal, a release, a pump connection and a safe way to trigger it. Building one takes tools, time and supervision, and it is the part most schools cannot spare.

## The problem

An ordinary student has almost no chance to experience the physics of a water rocket. Without a launcher they cannot fly one. Without flying one they cannot change the water volume, the pressure or the nozzle and see what happens. The most interesting questions in the topic are exactly those comparisons, and they stay out of reach.

Teachers face a second problem. Most explanations of water rockets stop at “more pressure goes higher.” The real behavior is richer: there is an optimum amount of water, the air cools as it expands, the flow through the nozzle can be choked, and a rocket can be unstable even when it looks fine. Those ideas are hard to teach without something to experiment on.

## Design goals

- **No hardware.** Anyone with a browser can run an experiment.
- **Real physics, not a toy.** The numbers should respond the way a real rocket does, so the tool is useful to teachers and to experienced hobbyists.
- **Built around local reality.** The default is the Nepali 2.5 L bottle, flown from Kathmandu at 1400 m, where thinner air changes the result.
- **Instant feedback.** Every input change recomputes the whole flight, so a student can try ten ideas in a minute.
- **Open to everyone.** One file, no account, no tracking, and accessibility settings from the start.

## What I built

Students enter the bottle size, nozzle diameter, water volume, pressure, fin shape, nose cone, launch angle and wind. The simulator then shows the rocket on a launch rail, plays the flight, and reports the results.

The physics model includes:

- Ideal gas law initialization of the trapped air.
- Adiabatic expansion, so the air cools during the flight.
- Water-phase thrust from Bernoulli flow with a discharge coefficient.
- Air-thrust phase after the water is gone, with choked and subsonic nozzle flow.
- The US Standard Atmosphere 1976, so altitude changes density, pressure and temperature.
- Mach-dependent drag, wind, and 2D vector motion with rotation.
- Barrowman stability analysis, with the center of gravity moving as water leaves.
- Fourth-order Runge-Kutta (RK4) integration for accuracy.

The results panel reports apogee, speed, Mach number, acceleration, thrust, impulse, specific impulse, minimum air temperature and stability margin. Students can export the full flight as CSV or JSON and analyze it in a spreadsheet.

## Design decisions

**Calculate live, animate on demand.** Results appear as soon as an input changes, and the animation is a reward rather than a wait. This keeps the loop between question and answer short.

**Show the rocket, not only the numbers.** The model shows the water level, the plume, and the center of gravity and center of pressure. A student can see why a rocket tumbles when the margin goes below one caliber.

**Warn, do not block.** The tool warns above 8 bar, when stability is poor, or when a rocket cannot lift off. Students learn from the failure instead of being stopped by it.

**One file.** A teacher can email it, host it on a school server, or open it from a USB drive in a room with poor internet.

**Accessibility and privacy.** Day and night mode, larger text, high contrast, reduced motion and a readable font are built in. All calculations stay in the browser, and nothing about the student is collected.

## How it can be used in class

The simulator turns a build-and-launch project into a set of experiments that fit in one lesson:

- **Find the best water fill.** Keep pressure fixed and change the water volume. Students discover that too little or too much water lowers the apogee.
- **Pressure versus altitude.** Compare the same rocket at 6 and 8 bar, then at sea level and in Kathmandu.
- **Nozzle size.** See how a wider nozzle gives more thrust for a shorter time.
- **Stability.** Shrink the fins until the margin drops below one caliber and watch the flight go wrong.
- **Wind and angle.** Test the effect of a tilted launch and a crosswind on range.
- **Data skills.** Export the CSV and plot altitude, speed and thrust against time in a spreadsheet.

A teacher can also run a simulation first and a real launch second, so students compare prediction with reality.

## Who it serves

- **Students** get a first experience of the physics without a launcher.
- **Teachers** get a way to introduce the concepts in depth, with a tool that answers “what if” questions during the lesson.
- **Hobbyists and amateurs** get a way to tune a design before building it.
- **Professionals** get a transparent model with real equations that is fun to explore and easy to inspect.

## Limitations and honesty

This is a strong engineering estimate, not a certified flight predictor. It has no parachute phase, assumes steady wind in one direction, simplifies the bottle neck, and uses a single body drag coefficient. I have not yet validated it against a large set of measured flights, and I am being clear about that. Real launches remain the final test, and the tool should never replace safety practice around pressurized bottles.

## What I learned

The launcher was never the real barrier. The real barrier was access to the experience of changing one variable and seeing the consequence. A simulator removes the hardware but keeps the question. Building it also forced me to learn the physics more carefully than I had when I only taught it: choked flow, adiabatic cooling and stability margins each changed how I explain water rockets.

## Next steps

- Validate the model against measured flights from real classes, and publish the comparison.
- Add a parachute and recovery phase.
- Add a launch-tube model.
- Write a short teacher guide with ready-made experiments and worksheets.
- Collect feedback from teachers and students to guide the next version.

## Links

Contact: subedimanishraj@gmail.com
