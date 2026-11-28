# Electrical Technology Lab

Fourteen interactive course modules for electronics, industrial controls, programming and technical mathematics. Each lab has a model, controls, measurements, a procedure and practice checks.

## Open the lab

Run `npm run dev` with Node.js 20 or later, then open the local address given in the terminal. The site uses browser-native JavaScript, HTML, and CSS. All application files are static, and the same paths work on GitHub Pages and locally.

Use `npm test` to check module imports and numerical and control-sequence behavior. The optional C# example runs with `dotnet run --project examples/dotnet/DeviceMonitor.csproj` and .NET 8.

## Course modules

| Course | Experiments |
|---|---|
| ELEC-124 | Switch and lamp wiring, continuity, and open-circuit diagnosis |
| ELEC-134 | Loaded DC divider, capacitor step response, and AC series RLC |
| ELEC-138 | Control panel wiring schedule, PLC input checkout, and open fuse |
| ELEC-141 | Half-wave and full-wave rectification, capacitor filter, and ripple |
| ELEC-142 | TL081 low-shelf EQ, op-amp closed-loop gain and clipping, and DC SCR latch |
| ELEC-143 | Rockwell-style seal-in, on-delay timer, edge counter, and binary display decoder |
| ELEC-144 | Siemens-style conveyor sequence, vision timer, reject pulse, and operator HMI |
| ELEC-155 | Transformer ratio, load VA, and motor current and speed |
| ELEC-231 | LabVIEW-style data flow, temperature acquisition, alarm, and CSV log |
| ELEC-233 | GPIO capture, debounce, and PWM timing |
| ELEC-236 | Automatic tank fill and drain, level switches, and independent high-high trip |
| COMS-170 | Input validation, variables, decisions, loops, and function return trace |
| COMS-176 | .NET device records, method-based alarm comparison, and filtered collection |
| MATH-116 | Linear and quadratic graphs, exponential and logarithmic equations, right triangles, and sine waves |

## Organization

- `src/catalog.js` declares the course index and each module's route.
- `src/modules/<course>/index.js` owns a course's experiments and controls.
- `src/shared/` holds common UI, graphics, and simulation models.
- `test/models.test.js` checks the model results and course imports.

For GitHub Pages, select **Deploy from a branch**, then `main` and `/(root)`. The included `.nojekyll` file serves the static files as written.

## Course alignment

The modules use original practice problems and training models. The ELEC-142 bench uses the nominal TL081 design values of two 4.7 kΩ resistors, a 10 kΩ linear potentiometer, and a 0.20 µF tone network. At 100 Hz and 0.500 Vpp in, the model predicts 0.238 Vpp cut, 0.500 Vpp center and 1.049 Vpp boost. Each experiment states the assumptions that affect its results.

- [Mott MyBackpack Electronics course descriptions](https://colss-prod.mottcsaas.elluciancloud.com/Student/Student/Courses/Search?Subjects=ELEC&QuantityPerPage=30&SearchResultsView=0)
- [Mott COMS-170 and COMS-176 course objectives](https://www.mcc.edu/infotech/includes/course-descriptions-rb.php)
- [Mott Electronics and Electrical Technology A.A.S.](https://www.mcc.edu/degree-pathway/ELEC.shtml)
