// ─────────────────────────────────────────────────────────────
//  This is the only file you need to edit to change the words.
//  Everything in the world (signs, easels, plinths, skill
//  blocks) is built from what is written here.
// ─────────────────────────────────────────────────────────────

export default {
  name: "Jerry Jiang",                            // the browser tab
  // Written on the ground where you land.
  welcome: "Welcome to Jerry's World",
  tagline: "aerospace engineering at Boston University",

  // Every place is a folder in the file drawer, with a smaller tab for each entry. Any entry can have these:
  //   photos: ["photos/a.jpg", { src: "photos/b.jpg", caption: "Sunset" }]
  //   pages: [{ title: "Japan", body: ["A line or two."] }, { title: "Peru" }]
  // Videos go in `photos` too (.mp4, .mov or .webm). `pages` follow the entry, which gets a button for each.
  // A page only needs a `title`. It can also have `meta` (a small line under it), `body`, `points`, `photos`,
  // `note`, `demo` and `code`. `tab` is a shorter name for the tab, if you want one.
  // The easy way to add pictures is the "Add pictures or videos" button: run python3 serve.py and open the page.

  about: {
    sign: "About",
    title: "About me",
    body: "I'm a senior at Boston University studying mechanical engineering, with a concentration in aerospace and a minor in mathematics. I'm passionate about computational fluid dynamics (CFD), from the physics and math at work inside a solver to the problems it can solve once it runs. The ones that excite me most are in hypersonics and rockets.",
    photo: { src: "photos/about-1.jpg", alt: "Jerry in a suit, sitting on a stone bench" },      // at the top left, the words beside it
    map: {                                        // a pin per country, at [longitude, latitude]. Click one for its cities and pictures
      title: "Travel",
      hint: "Click a country to see its cities and pictures.",
      pins: [
        { name: "United States", at: [-98, 39], cities: [{ name: "Boston", photos: [] }, { name: "New York", photos: [] }] },
        { name: "Iceland", at: [-18.9, 64.9], cities: [{ name: "Iceland", photos: [] }] },
        { name: "Portugal", at: [-8.2, 39.6], cities: [{ name: "Lisbon", photos: [] }, { name: "Porto", photos: [] }] },
        { name: "Spain", at: [-3.7, 40.2], cities: [{ name: "Madrid", photos: [] }, { name: "Barcelona", photos: [] }] },
        { name: "Switzerland", at: [8.2, 46.8], cities: [{ name: "Zurich", photos: [] }] },
        { name: "Italy", at: [12.5, 42.8], cities: [{ name: "Milan", photos: [] }, { name: "Venice", photos: [] }, { name: "Cinque Terre", photos: [] }, { name: "Florence", photos: [] }, { name: "Rome", photos: [] }] },
        { name: "Austria", at: [14.5, 47.5], cities: [{ name: "Vienna", photos: [] }, { name: "Salzburg", photos: [] }, { name: "Hallstatt", photos: [] }] },
        { name: "Czechia", at: [15.5, 49.8], cities: [{ name: "Prague", photos: [] }] },
        { name: "China", at: [104, 35], cities: [{ name: "Xi'an", photos: [] }, { name: "Chongqing", photos: [] }, { name: "Shanghai", photos: [] }, { name: "Xiamen", photos: [] }, { name: "Sanya", photos: [] }] },
        { name: "Taiwan", at: [121, 23.7], cities: [{ name: "Taiwan", photos: [] }] },
        { name: "Japan", at: [138.5, 36.2], cities: [{ name: "Tokyo", photos: [] }, { name: "Kyoto", photos: [] }, { name: "Osaka", photos: [] }] },
      ],
    },
    climbing: {                                   // a hold on the wall per climb. Click one for its video
      title: "Climbing",
      hint: "Click a hold to watch a climb.",
      holds: [
        { name: "Climb 1", photos: [] },
        { name: "Climb 2", photos: [] },
        { name: "Climb 3", photos: [] },
        { name: "Climb 4", photos: [] },
        { name: "Climb 5", photos: [] },
      ],
    },
  },

  // One easel per project, up to 6.
  // sketch: what is drawn on the easel: "airfoil", "rocket", "nozzle", "browser", "phone", "chart", "game", "robot" or "mountain"
  projects: {
    sign: "Projects",
    items: [
      {
        name: "Browser CFD solver", year: "Jul 2026 to now", sketch: "airfoil",
        tags: ["JavaScript", "CFD", "LES"], demo: "https://jerryjiang6255.github.io/LBM-solver-/", code: "https://github.com/jerryjiang6255/LBM-solver-",
        sections: {
          "Motivation": "Seeing how air moves around a shape usually takes expensive commercial CFD software or years of training. The tools that are easy to use give up the physics, and the ones with real physics take hours of meshing, setup and post-processing before you see a single flow field.\n\nI wanted to close that gap: a solver that opens in a browser tab with nothing to install, where you can draw any shape, change the flow while it runs, and build an intuition for wakes, separation and vortex shedding without a CFD background. I wrote it from scratch in JavaScript, then wrote it up as a paper and validated it against experimental data.",
          "Key challenges": [
            "Real time on a CPU. Plain JavaScript has no GPU to lean on, so every pass over the grid counted. I fused the whole collision step into one loop (density and velocity, equilibrium, stress, strain rate, eddy viscosity, wall correction and relaxation, with no arrays in between), stored the distributions direction by direction instead of node by node, and stream in place in four passes instead of through a scratch copy. That took a step from 14 passes over the grid to 5 plus the wall nodes.",
            "Boundaries that reflect. My first version used Zou-He inlets and outlets between no-slip walls, and pressure waves from startup bounced back and spoiled the wake. The inlet now resets to equilibrium at the set velocity every step, the outlet copies its neighbour behind a sponge over the last 15% of the domain that damps disturbances before they get there, and the top and bottom are open freestream.",
            "Staying stable as Re climbs. BGK goes unstable as the relaxation time approaches 0.5 and moves the wall with the viscosity. I tried MRT, then settled on a two-relaxation-time operator, and clamped the relaxation time at 0.545, below which the viscosity stops being physical. The Reynolds number slider works out its own ceiling from the body size and speed.",
            "Forces that don't cancel out. Summing raw distributions from both sides of a body loses the force in floating-point cancellation, so the background term is subtracted first, and only links facing out of the body (from the distance field's gradient) count, so the corners of a staircase wall don't add false drag.",
          ],
          "Design and approach": [
            "A D2Q9 lattice. Nine velocities at every node: each step the distributions relax toward equilibrium where they are, then stream to their neighbours. There are three grids, 160 × 80, 256 × 128 and 512 × 256, and Mach 0.15 or below is recommended, since D2Q9 only recovers incompressible flow to second order in Mach.",
            "Two collision operators. BGK and TRT can be switched while it runs. TRT relaxes the even and odd parts of each pair separately, tied by the magic parameter, which puts the no-slip wall in the same place at any viscosity:",
            { math: "Λ = (τ⁺ − ½)(τ⁻ − ½) = 3/16" },
            "Two turbulence models. Smagorinsky (C = 0.17) reads the strain rate straight from the non-equilibrium distributions, with no finite-difference pass. WALE (C = 0.325) builds it from the velocity gradient and goes to zero in pure shear, so it switches itself off near walls and in laminar flow. Either way the eddy viscosity enters the relaxation time:",
            { math: "τ = 3(ν₀ + νₜ) + ½" },
            "A wall model. Near walls, a log law (κ = 0.41, B = 5.2) solved for the friction velocity by Newton-Raphson in at most six iterations, with Van Driest damping (A⁺ = 25) blending the eddy viscosity to zero at the surface.",
            "Shapes without a mesh. Every body is a signed distance field: a cylinder, NACA 0012 and 2412 airfoils, a square, a lid-driven cavity, a nozzle and a block matrix. The field gives where the wall cuts each link, and interpolated (BFL) bounce-back uses it for sub-cell accuracy, run only over the nodes next to the wall.",
            "Walls you draw. In sandbox mode each brush stroke is rasterised onto the lattice as you draw, with Bresenham lines so a fast stroke leaves no gaps, and the new walls take standard bounce-back from the next step.",
            "Watching it run. Speed or Q-criterion fields, smoke tracers, a force monitor (lift, drag and Strouhal number), a convergence plot of mean speed, RMS fluctuation and density, and a compare mode that runs two set-ups side by side.",
          ],
          "Validation and results": [
            "Against XFOIL. Lift and drag on a NACA 0012 agree with XFOIL within 5% in incompressible flow.",
            "Against experiment. The benchmark is a cylinder, compared with Williamson (1989) for shedding frequency and Tritton (1959) for drag. Studies of Mach number and diameter came first, to pick an operating point (Mach 0.15, diameter 36 cells, 14% blockage on the fine grid).",
            "Shedding frequency. On the fine grid the Strouhal number is 0.177 at Re 100 and 0.188 at Re 200, against 0.165 and 0.192: within 7.3% and 2.1%. The coarse grid is off by 106% and the middle one by about 50%, so it converges with the grid, not the operator.",
            "Drag. Overpredicted on every grid, 2.48 times the experiment at Re 20 down to 1.37 times at Re 200, from the staircase edge of a curved wall and from blockage. Both shrink with every finer grid, so it is resolution, not the method. Lift stays exactly zero, as it should for a symmetric body.",
            "BGK against TRT. Within 2% of each other everywhere tested, as these grids are too coarse to show the difference. TRT stays the default for its wall accuracy and stability.",
            "Turbulence models. At Re 400 both LES models give a Strouhal number of 0.238 against 0.235 (1.3%), while no model overshoots to 0.261. Smagorinsky adds drag in the barely turbulent wake (2.254, against 2.105 for WALE and 2.094 with none), which makes WALE the better choice near transition.",
            "Wall model. It works and moves the results the right way, but at Re 400 the boundary layer is laminar, far below where the log law holds, so its numbers carry no weight yet.",
          ],
          "Try it out": "It runs in any browser, phones included, with nothing to install. Pick a body and drag the angle of attack or the Reynolds number while it runs, or turn on sandbox mode and draw your own walls into the flow.\n\nThe full method and validation are in my paper: [An Interactive Web-Based Lattice Boltzmann Sandbox for Real-Time Educational Flow Visualization](papers/lbm-sandbox.pdf) (PDF).",
          "Future work": [
            "WebGPU. The collision step needs nothing from its neighbours and streaming only the nearest ones, which suits a GPU. Moving the solver to WebGPU compute shaders could give one to two orders of magnitude more throughput, still in the browser. On finer grids drag could converge, and higher Reynolds numbers would bring the LES and wall models into the range they are made for.",
            "Learned turbulence models. Train machine learning models on fine, validated simulations to predict what a coarse grid misses: forces and near-wall velocity profiles.",
          ],
          "Skills": "JavaScript · Lattice Boltzmann method · LES (Smagorinsky, WALE) · Wall modelling · Signed distance fields · Performance optimisation · Validation · Technical writing",
        },
        // `film` is a video; `href` makes a picture or video a link.
        figures: [
          { at: "Motivation", place: "top", wide: true, film: "photos/cfd-vortex.mp4", loop: true, caption: "A Kármán vortex street behind a cylinder at Re 300, in real time" },
          { at: "Design and approach", place: "right", wide: true, film: "photos/cfd-aoa.mp4", loop: true, caption: "Sweeping the angle of attack while it runs: the flow separates, then reattaches" },
          { at: "Validation and results", place: "end", wide: true, photos: [{ src: "photos/cfd-st.jpg", alt: "Strouhal number against Reynolds number on three grids" }, { src: "photos/cfd-cd.jpg", alt: "Drag coefficient against Reynolds number on three grids" }], caption: "Grid convergence: shedding frequency, then drag" },
          { at: "Validation and results", place: "end", wide: true, photos: [{ src: "photos/cfd-les-st.jpg", alt: "Strouhal number with and without LES models" }, { src: "photos/cfd-les-cd.jpg", alt: "Drag coefficient with and without LES models" }], caption: "Smagorinsky, WALE and no model, Re 200 to 400" },
          { at: "Try it out", place: "top", wide: true, film: "photos/cfd-draw.mp4", loop: true, href: "https://jerryjiang6255.github.io/LBM-solver-/", caption: "Open the solver and draw your own ↗" },
        ],
      },
      {
        name: "Thrust structure", year: "May 2025 to now", sketch: "rocket",
        summary: "The thin-shell structure that carries engine thrust into Argo, the BU Rocket Propulsion Group's rocket.",
        points: [
          "Tested quarter-shells on a hydraulic press under a 3,500 lbf load, checking hand calculations and FEA.",
          "Wrote MATLAB tools to size the shell, with a projected 30% saving in structural mass.",
          "Verified lugs and bolts to a factor of safety of at least 2.",
        ],
        tags: ["MATLAB", "FEA", "Structures"], demo: "", code: "",
      },
      {
        name: "Hybrid intro project", year: "Jan to Jun 2024", sketch: "nozzle",
        tags: ["SolidWorks", "FEA", "Propulsion"], demo: "", code: "",
        // Written like an internship: a heading and its words (a paragraph, or a list in [ ]). A blank line starts a new paragraph.
        sections: {
          "Motivation": "BURPG, the Boston University Rocket Propulsion Group, was the first club I joined at BU. At its first info session I was captivated by everything about it: the team, what they had built, the people and the lab. It confirmed my decision to become an aerospace engineer.\n\nThe Hybrid Intro Project was my first time touching an aerospace project, so it holds a special place for me.",
          "Key challenges": "A very steep learning curve. I came in knowing nothing about aerospace, or engineering in general. I spent countless hours and late nights reading Rocket Propulsion Elements, asking senior members questions at office hours, taking notes and watching videos until it made sense.",
          "Design and approach": [
            "A bell, not a cone. An 80% bell turns the exhaust to flow straight out the back, so less thrust is lost to flow spreading sideways, and it does so in 80% of the length of a 15° cone. I also treated the project as a step in learning, and wanted a design that pushed me to learn more.",
            "Sized it by hand. From the chamber conditions (80 psi, 3,250 K, 13 g/s), I worked out a 7.2 mm throat, an 18.4 mm exit and the critical pressure at the throat.",
            "Drew the contour. Two arcs around the throat, of 1.5 and 0.4 throat radii, then a quadratic Bézier curve from 30° at the start of the bell to 8.5° at the exit:",
            { math: "x(t) = (1 − t)² Nₓ + 2(1 − t) t Qₓ + t² Eₓ          0 ≤ t ≤ 1" },
            "Modeled it in SolidWorks, with a five-bolt flange to mount it.",
          ],
          "Validation and results": [
            "Reviewed at every stage. Engineering feedback from CoDR and PDR refined the nozzle, so the CDR presented a finished design ready for fabrication and testing.",
            "Checked in FEA. A static study in SolidWorks under the internal pressure of hot fire, to the NASA-STD-5005D safety standard, against a yield strength of 5,192 psi.",
            "Hot fired. I led a team of 4 to a static hot fire. The 80% bell gives a calculated specific impulse of 274.41 s at optimal altitude and 34.98 N of thrust.",
          ],
          "Skills": "SolidWorks · SolidWorks Simulation (FEA) · Bell nozzle design · Compressible flow · 3D printing · Design reviews (CoDR, PDR, CDR)",
        },
        // Pictures among the words. at: the section they belong to. place: "left" or "right" (the words wrap around them),
        // "top" (across the page, before the words) or "end" (after the words, side by side). Several pictures make a
        // stack of prints, turned with its < and >. wide: landscape, each shown whole. film: a video ("" for
        // an empty frame until there is one); with loop it plays silently on repeat, like a GIF.
        figures: [
          { at: "Motivation", place: "right", caption: "My first part, printed", photos: [
            { src: "photos/hip-print-1.jpg", alt: "The printed nozzle standing on its flange" },
            { src: "photos/hip-print-2.jpg", alt: "The printed nozzle lying on its side" },
          ] },
          { at: "Design and approach", place: "left", caption: "My notes: contour, sizing, performance", photos: [
            { src: "photos/hip-notes-1.jpg", alt: "Hand-drawn nozzle contour, with the Bézier curve worked out" },
            { src: "photos/hip-notes-2.jpg", alt: "Hand calculations of area ratio, throat and exit size" },
            { src: "photos/hip-notes-3.jpg", alt: "Hand calculations of exit velocity, thrust and specific impulse" },
          ] },
          { at: "Design and approach", place: "end", wide: true, caption: "The contour, in inches", photos: [
            { src: "photos/hip-contour.jpg", alt: "The nozzle wall profile sketched in SolidWorks, with its 30° and 8.5° angles" },
          ] },
          { at: "Design and approach", place: "end", wide: true, caption: "The CAD model", photos: [
            { src: "photos/hip-cad-2.jpg", alt: "The nozzle in SolidWorks: a flange with five bolt holes, then the bell" },
            { src: "photos/hip-cad-3.jpg", alt: "A section through the nozzle, showing the throat" },
            { src: "photos/hip-cad-1.jpg", alt: "The nozzle bolted to its adapter" },
          ] },
          { at: "Validation and results", place: "top", film: "photos/hip-hotfire.mp4", loop: true, caption: "The static hot fire" },
          { at: "Validation and results", place: "right", wide: true, caption: "Stress under hot fire pressure", photos: [
            { src: "photos/hip-fea.jpg", alt: "SolidWorks von Mises stress plot: the nozzle stays blue, far below yield" },
          ] },
        ],
      },
    ],
  },

  // One plinth in front of the tower per job, up to 5. Newest first: it ends up on the right.
  // gear: what the job lets you equip: "nozzle", "fan" or "hypersonic" (see src/gear.js). It also picks what stands on the plinth
  experience: {
    sign: "Internships",
    items: [
      {
        company: "Specter Aerospace", team: "Performance Team", role: "Hypersonic CFD intern", dates: "Jan 2027 to present", gear: "hypersonic",
        points: [],                               // TODO: add your role, dates and what you did
        note: "Details coming soon.",
      },
      {
        company: "GE Aerospace", team: "Aeroacoustic Team", role: "Engines Intern", dates: "May to Aug 2026", gear: "fan",
        // Each section is a heading and its words: a paragraph, or a list in [ ]. A blank line starts a new paragraph.
        // `figures` places pictures among them, as on a project (see the Hybrid intro project).
        figures: [
          { at: "Objective", place: "right", caption: "A GE fan, from the front", photos: [{ src: "photos/ge-3.jpg", alt: "The fan of a GE engine, seen from the front" }] },
          { at: "Engineering approach", place: "left", caption: "A GE engine core", photos: [{ src: "photos/ge-2.jpg", alt: "A GE engine core on a display trailer" }] },
          { at: "Side projects", place: "right", caption: "GE's J33, cut open", photos: [{ src: "photos/ge-1.jpg", alt: "A cutaway of GE's J33 turbojet, its centrifugal compressor opened up" }] },
        ],
        sections: {
          "Objective": "Build a way to simulate the noise made when the fan's wakes hit the outlet guide vanes on GE's open fan, using ANSYS Fluent. GE's in-house solver only accepts structured meshes. Fluent accepts unstructured ones, which made the open fan case far more efficient to set up, especially with sliding mesh interfaces between the rotating and still parts.",
          "Role and ownership": "I owned the whole workflow, from meshing a single blade to a full-wheel case ready to run in Fluent. I wrote the best-practice guides the team would use after me.",
          "Key challenges": [
            "Resolving the tones. Each blade passing frequency (BPF) harmonic needs a smaller cell size to capture it, so the mesh grew to about 700 million cells.",
            "Fluent's quirks. Importing, merging and rotating mesh zones caused crashes and glitches that weren't documented anywhere.",
          ],
          "Engineering approach": [
            "Calculated the BPF harmonics and sized cells from them. With B blades at N rpm, the nth harmonic is fₙ, and the largest cell must fit enough points per wavelength (PPW) into its wave:",
            { math: "fₙ = n · B · N / 60          Δx ≤ c / (fₙ · PPW)" },
            "I built a modular refinement zone inside the far-field domain, so switching from 1 to 3 BPF only meant changing one sketch.",
            "Meshed one fan passage and one vane passage in AutoGrid5 and checked their quality. I then copied and rotated them into full wheels in Fluent, doubling the group each time (1, 2, 4 blades) to cut the number of steps, and joined the wheels with sliding interfaces.",
            "Recorded every crash and its workaround as I went.",
          ],
          "Outcome": [
            "A complete, documented workflow that takes a single-blade mesh to a run-ready full-wheel case in Fluent, plus a step-by-step AutoGrid5 guide for the team.",
            "I handed the case over ready to run. At about 700 million cells, it needs 2 to 4 weeks on 1,024 cores, so the results came after my internship.",
          ],
          "What I'd do differently": "Ask for help sooner. Some of my blockers were access problems that only my manager or IT could fix. Raising them earlier would have left time to run the simulation and see the results myself.",
          "Side projects": {      // name, then what it was, each on its own line
            "Atmospheric attenuation": "Engine noise data is corrected for how much sound the air absorbs between source and microphone. I added the standardized \"exact\" method, which splits each band into 512 sub-bands, to the team's existing Excel tools without breaking the older methods. I also fixed the unit and edge-of-spectrum bugs that had been returning zero attenuation.",
            "Actran nearfield study": "I tested how the size of the nearfield boundary around the engine inlet changes the noise prediction. I shrank the boundary step by step while keeping enough elements per wavelength at 3 BPF.",
            "NASA Glenn wind tunnel testing": "I traveled to NASA Glenn Research Center to support open fan wind tunnel testing.",   // TODO: one line from Jerry on what he did there
          },
          "Skills": "ANSYS Fluent · Fluent Meshing · AutoGrid5 · SpaceClaim · Actran · Excel VBA · Linux HPC · Aeroacoustics",
        },
      },
      {
        company: "Laminr", team: "Propulsion Team", role: "Propulsion Engineer", dates: "Sep 2025 to present", gear: "nozzle",
        points: [
          "Designed 16 nozzle configurations for an altitude-adaptive rocket nozzle.",
          "Ran 10 ANSYS Fluent simulations, from sea level up to 65 km, to build full thrust profiles.",
          "Led a team of engineers in setting up a CFD workflow that picks the right level of detail for each question.",
          "Built a nozzle heat transfer model that cut prediction error from about 25% to 10–15%.",
        ],
        figures: [      // diagrams and plots, so each is wide: shown whole
          { at: "Role and ownership", place: "right", wide: true, caption: "Designing a contour, by Rao's method", photos: [
            { src: "photos/laminr-2.png", alt: "Rao's bell contour: a circle at the throat, then a parabola out to the exit" },
            { src: "photos/laminr-6.png", alt: "Rao's parabola angles against expansion ratio, for bells 60% to 100% long" },
            { src: "photos/laminr-5.png", alt: "The nozzle contour sketched in SolidWorks" },
          ] },
          { at: "Outcome", place: "left", wide: true, film: "photos/laminr-1.mp4", loop: true, caption: "A Fluent run converging" },
          { at: "Engineering approach", place: "end", wide: true, caption: "The nozzle domain, with shocks in the bell", photos: [{ src: "photos/laminr-4.png", alt: "Velocity through the nozzle, with shocks in the bell" }] },
          { at: "Engineering approach", place: "end", wide: true, caption: "The plume domain behind it", photos: [{ src: "photos/laminr-3.png", alt: "Velocity in the exhaust plume behind the nozzle" }] },
        ],
        sections: {
          "Objective": "Measure how much more efficient Laminr's altitude-adaptive nozzle is than fixed bell nozzles across a first-stage ascent, using a Rutherford-class engine sized from public data.",
          "Role and ownership": "I took each nozzle from physics to results: designing the contour, meshing it, running it in Fluent and post-processing the thrust. I also built a MATLAB script that checks convergence through mass flow balance, and I led the team members running the other cases.",
          "Key challenges": [
            "Limited computing power. Sixteen nozzle designs at 10 altitudes each meant 160 simulations, with very few cores to run them on.",
            "Learning ANSYS from scratch, while still getting results we could trust.",
          ],
          "Engineering approach": [
            "Split each case into two domains: the nozzle and the exhaust plume. Because the flow leaves the nozzle supersonic, nothing downstream can travel back up into it. The flow inside therefore depends only on the geometry and chamber conditions, not on altitude.",
            "Ran each nozzle once, saved the flow at its exit, and fed it into 10 small plume runs, one per altitude from sea level to 65 km.",
            "Bracketed the answer by designing every nozzle twice: once assuming the exhaust keeps reacting (equilibrium) and once assuming it stops at the throat (frozen). The true performance sits between the two.",
          ],
          "Outcome": [
            "Full thrust and specific impulse profiles from sea level to 65 km for each nozzle.",
            "In early results, the adaptive nozzle on a 60% Rao bell gave about 1.6% more specific impulse at sea level and about 5.5% more at 11 km than the fixed version.",
            "Frozen chemistry gave about 9% less sea-level thrust than equilibrium, which set the lower bound for each design.",
          ],
          "What I'd do differently": "Check the two-domain shortcut against one full coupled run at sea level, where the nozzle is overexpanded. That is the condition where the assumption is weakest, and one comparison would have shown exactly how far to trust it.",
          "Skills": "ANSYS Fluent · ANSYS Meshing · CFD-Post · NASA CEA · MATLAB · Excel · Nozzle design (Rao, MOC)",
        },
      },
    ],
  },

  education: {
    sign: "School",
    building: "BU Center for Computing & Data Sciences",   // shown if you climb to the roof
    items: [
      {
        tab: "Undergraduate", company: "Boston University", dates: "Graduating Jan 2028",
        facts: { Degree: "B.S. Mechanical Engineering", Concentration: "Aerospace", Minor: "Mathematics", GPA: "3.6" },      // a short table under the title
        // Relevant coursework, the five with constellations first, then the rest; a button each on this page that opens the course as a card: its name, `code`, a short
        // description from its syllabus (`about`) and Jerry's own `review`, his course reflection ("More to come." until he writes it).
        // A course with `stars` is also a constellation behind the school (there is room for 5), labelled with `short`
        // if it has one. `stars` picks its shape: airfoil, nozzle, plane, flame or shock (see src/sky.js).
        courses: [
          { name: "Compressible Flow & Propulsion", code: "ME 425", short: "Compressible Flow", stars: "nozzle", about: "Compressible flow and its use in propulsion: normal and oblique shocks, Prandtl-Meyer expansions, Rayleigh and Fanno flow, nozzles and diffusers, and the drag and lift of supersonic airfoils, ending with cycle analysis of ramjet, turbojet and turbofan engines.", review: "I really enjoyed this class even though it was at 9 am. I thought the content was very interesting, especially shocks and how they form. It was honestly a very easy, straightforward class, much like thermodynamics: everything was step by step, so on the homework and exams, if you knew the type of problem and the steps it needed, it was very easy to solve. It also wasn't calculation heavy, as long as you knew how to read the tables (isentropic, normal shock, friction)." },
          { name: "Aerodynamics", code: "ME 421", stars: "airfoil", about: "The aerodynamics of aircraft: potential flow and panel methods, thin airfoil theory, Prandtl's lifting line, linearized compressible flow, boundary layers and propellers. Computer projects in XFOIL, OpenVSP/VSPaero and XROTOR, and wind tunnel labs measuring the pressure around symmetric and cambered wing sections.", review: "One of my favorite classes I've taken. The content was very interesting, and learning it made me see things from a different perspective: everything can be seen through an aerodynamic lens. Right before the midterm, for example, I realized why golf balls have dimples, and the aerodynamic reason behind it. The material itself was very challenging. It took a lot of critical thinking and understanding the formulas and topics conceptually, really understanding the why behind them and not just where to plug in the numbers. That was hard, but also very rewarding, which is one of the reasons I liked it so much." },
          { name: "Heat Transfer", code: "ME 419", stars: "flame", about: "The three modes of heat transfer: steady and transient conduction, forced and natural convection, boiling and condensation, heat exchangers by effectiveness-NTU, and radiation with view factors, plus the analogy to mass transfer. Two labs and a COMSOL simulation project.", review: "This class felt especially easy to me, since it was mainly memorizing the equations for the different heat transfer cases, such as steady state or transient, and plugging the numbers into the formulas, although the formulas themselves were very intensive. I think the main part of the course is identifying which case you're in, which isn't too hard, since it's pretty straightforward and there are only so many that can be solved." },
          { name: "Aircraft Performance and Design", code: "ME 408", short: "Aircraft Design", stars: "plane", about: "Conceptual design of fixed-wing and rotary-wing aircraft: requirements, sizing, performance, wings, rotors, fuselage, empennage, propulsion, high-lift devices, structures, stability and control, and cost. Teams take three designs, one each of military, commercial and general aviation, through two design reviews.", review: "This class was not what I was expecting at all. I came in expecting hands-on work, trying to build an aircraft, mainly from an aerodynamic perspective. Instead it mainly focused on the details and logistics of building an aircraft, such as mission requirements, cost and performance. I learned a lot about the other sides of aircraft design, away from the technical parts, which gave me much better context for aircraft design choices." },
          { name: "Methods of Applied Mathematics I", code: "MA 561", short: "Applied PDEs", stars: "shock", about: "Partial differential equations, solved both analytically and numerically: characteristics, nonlinear waves and shocks, Fourier series, separation of variables, finite differences and spectral methods, Green's functions, Fourier transforms and evolution equations, with a semester-long case study of a real application, done in pairs.", review: "This was undoubtedly the hardest class I've ever taken. Maybe it's because I'm not familiar with the structure and expectations of math classes as opposed to engineering classes. Reading the textbook for each chapter felt like deciphering a different language, because I had to go back and learn the notation, the basic proofs and the justifications the textbook assumes the reader already knows. The class was also a lot more theoretical than a typical engineering class (though I believe not by much for a typical math class, which is insane), so visualizing it or understanding its applications was very hard, since they were limited to very niche cases, unlike engineering courses, which can be applied almost everywhere. Still, I enjoyed the class despite its difficulty, because the content itself was very interesting. Understanding and proving some of the math behind typical engineering equations really made me understand those equations better." },
          { name: "Advanced Calculus", code: "MA 411", about: "Calculus in higher dimensions: partial differentiation, multiple, line and surface integrals, and vector calculus, building to the integral theorems of Gauss and Stokes, then, as time allows, inner product spaces, Hilbert spaces and Fourier analysis.", review: "This class felt like a short continuation of differential equations. There weren't many new concepts, but we went in depth on the proofs of what we'd learned in differential equations. It was a new class taught by a new professor, so the content might not have been fully fleshed out yet." },
          { name: "Differential Equations", code: "MA 226", about: "An introduction to ordinary differential equations, taught from Blanchard, Devaney and Hall's Differential Equations, with weekly problem sets and three exams.", review: "A fun class, although at the beginning I didn't realize how useful its content was until much later on." },
          { name: "Electromechanical Design", code: "ME 360", about: "A project-based course in designing electromechanical systems: mechanism design and multibody simulation, Arduino sensing and motor control, PID control and motor sizing, all built and tested as physical prototypes, ending with a 2.5-degree-of-freedom linear stage.", review: "A very fun, team-based class where we worked on three projects over the semester. My team definitely made the experience a lot better: I think we matched each other's vibes and complemented each other well." },
          { name: "Introduction to Materials Science", code: "ME 306", about: "How a material's structure sets its properties: atomic bonding, crystal structures and defects, diffusion, mechanical properties, dislocations and strengthening, failure, phase diagrams and phase transformations, then ceramics and polymers. Two labs and a video presentation.", review: "This class honestly felt more like an AP class in high school, because we covered a lot of topics without going deep into any of them. The topics themselves were interesting but didn't align too well with my interests." },
          { name: "Mechanics of Materials", code: "ME 305", about: "How solid materials carry load and deform, taught from Goodno and Gere's Mechanics of Materials, with two midterms and a final exam.", review: "This was a very fun class for me, because I love physics and mechanics, so everything came pretty naturally and felt straightforward. What I learned did come in clutch once, in my SpaceX interview. Unfortunately it was just for the wrong team." },
          { name: "Energy and Thermodynamics", code: "ME 304", about: "The first and second laws for closed and open systems, fluid and gas properties, entropy and isentropic efficiency, applied to refrigeration, heat pump, vapor power and gas power cycles. Two labs: a first-law boiling lab and a second-law refrigeration lab.", review: "The class itself was very straightforward, since it was just knowing which cycle it is and taking the right path to solve it, so I found it pretty easy. But it was my first 9 am class, so I barely showed up to any lectures, and the professor even asked me during the final if I was one of his students. Since the attendance bonus raised the base points of the class instead of just adding to the total, my grade dropped a letter. I definitely got the grade I deserved, and learned a very valuable lesson for the future." },
          { name: "Fluid Mechanics", code: "ME 303", about: "Fluid statics and the Bernoulli equation, then the continuity, momentum and energy equations in integral and differential form. From there, potential and viscous flow, dimensional analysis, pipe flow, and external flow with drag and lift, with a lab and a numerical simulation exercise.", review: "This was my first introduction to fluid flow, and it really sparked my interest, especially Bernoulli's principle. We went much deeper than AP Physics, which brought in a lot of interesting topics." },
          { name: "Engineering Mechanics II", code: "ME 302", about: "The dynamics of particles and rigid bodies: kinematics in moving reference frames, momentum and energy principles, Lagrange's equation and mechanical vibrations, with a laboratory project.", review: "This was such a fun class. I took it over the summer, so it was my only focus, and I could dedicate a lot more time to studying edge cases and understanding the concepts. It was also very calculation intensive, with three or four frames of reference later in the course, but solving them correctly felt so rewarding, which is why I enjoyed the class so much." },
        ],
      },
      { tab: "Graduate", company: "Graduate", note: "Details to come." },
    ],
  },

  // Everything here opens from the wind tunnel.
  research: {
    sign: "Research",
    ride: {                                       // the one you can fly, off the edge beside it
      name: "eVTOL", from: "NASA ULI research",
    },
    // Each project reads like a written internship (`sections`), its pictures among the words (`figures`).
    items: [
      {
        tab: "Rotor wake", company: "NASA ULI, BU Unsteady Fluid Mechanics and Acoustics Lab",
        role: "Tracking a rotor's tip vortices", team: "Research Assistant, NASA ULI, BU Unsteady Fluid Mechanics and Acoustics Lab", dates: "Ongoing",
        sections: {
          "Research question": "How does the wake of each blade of a five-blade rotor in yawed flow develop over one revolution? Where does each tip vortex go, how large is it, and how quickly does its vorticity fade? And can all of that be pulled out of the CFD automatically, instead of by hand?",
          "Why it matters": "When a blade cuts through the wake of the blade ahead of it (blade–wake interaction), it produces unsteady loads, vibration and noise on rotorcraft and eVTOL rotors. Fast analytical wake models can predict this, but they need real wake geometry to be checked against.\n\nThe CFD holds that geometry only as an unlabelled Q-criterion isosurface of about 10 million triangles per snapshot, with the five wakes tangled together near the rotor. Turning 257 of these snapshots into clean vortex paths for each blade makes the wake something you can measure and compare with the models.",
          "My contributions": [
            "Reading the data. Worked out FieldView's binary file format from a reference C file, since we have no FieldView licence, and wrote readers in MATLAB and Python.",
            "The tracker. Designed it in MATLAB, then ported it to Python to run on BU's Shared Computing Cluster (SCC).",
            "The pipeline. Built the pipeline that scans every file, tracks every blade in every snapshot, and averages the results into a single revolution.",
            "Verification. Wrote the checks that found where the tracking failed, and fixed it.",
          ],
          "Key challenges": [
            "No labels. Nothing on the surface says which of the five wakes belongs to which blade, or where each one leaves its tip.",
            "Wakes that merge. Near the blades the wakes touch and merge, so a cut through a tube is often only partly visible.",
            "A new mesh every time. Every snapshot is a different mesh, so the data can't be averaged point by point.",
            "No rotor speed. The rotor speed wasn't given, and the 257 snapshots span many revolutions.",
          ],
          "Methods": [
            "Slicing. Each snapshot is cut by 361 half-planes through the rotor axis, 1° apart, starting at each blade tip. Each cut shows the tube as a ring, and the ring's centre is the vortex centre.",
            "Finding each tube. Candidate rings are traced back to their own blade's tip, rather than starting at the tip, where the tube is still attached to the blade.",
            "Following it. The tracker follows the tube using vorticity as its main guide: a ring is accepted only if its vorticity matches the running value, and sudden jumps are rejected as blade–wake interaction.",
            "Trimming. A second pass finds the best circle in each ring by consensus, trimming off excess wake. Rings with no trusted circle get interpolated centres.",
            "Phase without RPM. Measuring the blade tips in every file gives 10° of rotation per snapshot, so 36 snapshots (1440 timesteps) make a revolution. Snapshots at the same phase from different revolutions are averaged, 7 or 8 per phase.",
            "Averaging curves. The tracked curves (centre, radius and vorticity against wake age) are averaged, not the meshes.",
            "On the cluster. The tracker runs as a 257-task array job on the SCC, about 25 s per snapshot.",
            "Checks. A failure report built from the logs, and an identity check that compares each blade with the same blade in neighbouring snapshots.",
          ],
          "Findings": [
            "The wake repeats. Between revolutions the vortex centres agree to about 0.002 to 0.008 in, roughly 1 to 2% of the tube radius.",
            "How far it reaches. The tracker follows each wake out to about 240° to 290° of wake age. The tube radius is about 0.1 to 0.5 in, against a rotor radius of about 12 in.",
            "Failures had a pattern. In the first full run a blade was lost in 81 of 257 snapshots, every time when it pointed roughly sideways (about ±90° azimuth). Retrying the search at other wake ages recovered all five blades in all 257 snapshots.",
          ],
          "Skills": "Python (NumPy, SciPy, Matplotlib) · MATLAB · HPC job arrays on the SCC · CFD post-processing · FieldView data formats · Q-criterion and vortex dynamics · Computational geometry · Data verification",
        },
        figures: [
          { at: "Research question", place: "top", wide: true, film: "photos/wake-spin.mp4", loop: true, caption: "The rotor and its wake in the CFD, coloured by vorticity" },
          { at: "Key challenges", place: "right", wide: true, photos: [
            { src: "photos/wake-render.jpg", alt: "The rotor's tip vortices as tubes, coloured by vorticity, spiralling down and merging" },
            { src: "photos/wake-top.jpg", alt: "The rotor from above, its wakes tangled together near the blades" },
          ], caption: "The raw wake, coloured by vorticity" },
          { at: "Methods", place: "right", wide: true, photos: [
            { src: "photos/wake-phase.jpg", alt: "The blade angle measured in three snapshots, showing 10 degrees of rotation between them" },
          ], caption: "Measuring the blade angle in each snapshot" },
          { at: "Findings", place: "left", wide: true, photos: [
            { src: "photos/wake-tubes.jpg", alt: "Each blade's tracked wake surface in its own colour" },
            { src: "photos/wake-centres.jpg", alt: "Each blade's tracked vortex centre line, starting at its tip" },
          ], caption: "Wake surfaces and vortex centres of all five blades" },
          { at: "Findings", place: "end", wide: true, photos: [
            { src: "photos/wake-vorticity.jpg", alt: "Vorticity along each blade's wake against angle from the blade tip" },
          ], caption: "Vorticity along each blade's wake" },
        ],
      },
      {
        tab: "SUI trailing edge", company: "NASA ULI, BU Unsteady Fluid Mechanics and Acoustics Lab",
        role: "Quadrotor forces in CHARM: effects of airfoil geometry", team: "Research Assistant, NASA ULI, BU Unsteady Fluid Mechanics and Acoustics Lab", dates: "May 2025 to 2026",
        sections: {
          "Research question": "CHARM is a mid-fidelity rotor code: it predicts a rotor's forces by adding up the lift, drag and moment of each blade section, read from airfoil tables. The propellers on the SUI Endurance quadrotor were laser scanned, and the scanned sections come out with open trailing edges. Does that small gap at the back of the airfoil change what CHARM predicts for the whole vehicle, and how should it be closed?",
          "Why it matters": "Full CFD is too expensive for design sweeps, which is why tools like CHARM exist, but they are only as good as the airfoil tables they are given. Small multirotors and Advanced Air Mobility vehicles fly at low Reynolds numbers, where subtle geometry changes sectional lift and moment. Since CHARM integrates those coefficients along the whole span, a small error in one table becomes an error in thrust and in the moments used for stability and control.",
          "My contributions": [
            "Airfoil tables. Built XFOIL tables from the scanned T-Motor P15x5 sections with three trailing-edge treatments, and compared them against NASA's CFD-based table.",
            "Rotor simulations. Ran over 100 CHARM rotor simulations of the SUI Endurance quadrotor and compared forces and moments with experiment.",
            "Validation. Validated airfoil data in XFOIL, cutting discrepancies with CFD by 30%.",
            "Collaboration. Worked with 6 institutional research teams as part of the larger CHARM modeling effort led by Prof. Sheryl Grace.",
          ],
          "Methods": [
            "Geometry. Laser-scanned propeller sections were the baseline. I made three XFOIL tables at a Reynolds number of 250,000: the original open trailing edge, a manual linear closure (straight segments meeting at the midpoint, tangent to the surface), and XFOIL's own closure (gap 0, blending distance 0.2 chord).",
            "Only the outboard span. Only the outer third of the blade (66% to the tip) was changed, since changes further in made no difference in CHARM.",
            "Reference. Each table was compared against a FUN3D RANS table (Spalart–Allmaras) from NASA, in lift, drag and pitching moment against angle of attack.",
            "Vehicle runs. The tables went into CHARM simulations of the SUI Endurance at 3500 RPM and zero yaw, sweeping pitch from −10° to 10°, and the predicted forces and moments were compared with experiment.",
          ],
          "Findings": [
            "Open edges overpredict thrust. The open trailing edge gives higher lift at low angles of attack, so CHARM overpredicts vertical force at every pitch angle.",
            "Closed edges match CFD. Both closed tables follow the CFD-based table closely in lift and in the predicted forces.",
            "A narrow window. Most of the difference comes from the −3° to 3° range of angle of attack, where the propeller sections spend most of steady forward flight.",
            "Moments follow Cm. Differences in sectional pitching moment carry straight through to the vehicle's pitching moment (My), so trailing-edge treatment matters for stability and control predictions.",
            "Cheap tables can replace CFD. A simple geometric closure lets XFOIL tables match CFD-based data without the cost of CFD, which is useful for early design and sensitivity studies.",
            "A follow-on. I later applied the same method to a Joby propeller: XFOIL-closed tables for its sections at Reynolds numbers of 200,000, 500,000 and 1,000,000. Reynolds number made little difference to hover thrust, and running the original open sections showed no significant difference either, since the gap was so small.",
          ],
          "Publications": "A. Rozman, E. Macrae-Sadek, J. Jiang, S. Becken, E. Dy, M. Cable, D. Gardner and S. Grace, \"Prediction of performance and noise of a small quadrotor using CHARM,\" AIAA SciTech Forum, 2026. My airfoil table study is its section on airfoil geometry, and I am the first undergraduate co-author.",
          "Skills": "CHARM · XFOIL · Airfoil aerodynamics · Rotor aerodynamics · Comparing with CFD and experiment",
        },
        figures: [
          { at: "Research question", place: "right", wide: true, photos: [{ src: "photos/sui-vehicle.jpg", alt: "The SUI Endurance quadrotor on the ground" }], caption: "The SUI Endurance quadrotor" },
          { at: "Methods", place: "right", wide: true, photos: [
            { src: "photos/sui-te.jpg", alt: "A propeller section near the trailing edge, scanned open and closed two ways" },
            { src: "photos/sui-geo.jpg", alt: "The whole propeller section, closed two ways, beside NASA's" },
          ], caption: "The section at 74% span, open and closed two ways" },
          { at: "Findings", place: "left", wide: true, photos: [
            { src: "photos/sui-cl.jpg", alt: "Lift coefficient against angle of attack for four airfoil tables" },
            { src: "photos/sui-cd.jpg", alt: "Drag coefficient against angle of attack for four airfoil tables" },
            { src: "photos/sui-cm.jpg", alt: "Pitching moment coefficient against angle of attack for four airfoil tables" },
          ], caption: "Lift, drag and pitching moment: three XFOIL tables and one RANS" },
          { at: "Findings", place: "end", wide: true, photos: [
            { src: "photos/sui-forces.jpg", alt: "Forces and moments on the SUI quadrotor against pitch, predicted with each table and measured" },
          ], caption: "SUI forces and moments in CHARM against experiment, 3500 RPM, varying pitch" },
        ],
      },
    ],
  },

  leadership: {
    sign: "Leadership",
    items: [
      {
        company: "SASE", team: "Society of Asian Scientists and Engineers", role: "Community Service Chair", dates: "2024 to 2026",
        // A scrapbook, oldest first. Each event is a main polaroid (its name, `place` and date written under it) with any
        // others around it, placed on a six-column grid: `row` (or the rows it spans, like "4/6"), `col` (the columns it
        // spans, like "1/4") and `drop` (px lower in its row).
        // photos: the first is the main one, the rest go around it ({ src, alt } for a picture, { film } for a short clip
        // that loops silently, `focus` like "50% 72%" for the part to keep when cropped). `before` is how many go on its
        // left (half if left out), `sides` how many empty frames to keep until there are pictures, `size: "big"` makes the
        // main one bigger, `wide` makes an empty one landscape.
        // `shuffle` makes them shuffled pics: a click on one behind swaps it with the main one. `stack` makes them stacked
        // pics instead: one pile of polaroids, turned with its < and >. `behind` stacks more pictures
        // behind the main one; with `shuffle` the others swap with its front.
        // `note` is a sentence or two, put by hand in a gap on the same grid ({ text, row, col, drop, side: start, center
        // or end, x: px to nudge, w: width in em, 9.5 if left out }), with an arrow to the main polaroid (`to: "more"`: to
        // the `more` stack instead).
        // `around` puts the others in two columns around the main one instead of in a row.
        // `more` is a stack of more pictures at the end, after the others (turned with its < and >).
        // `vlogs` are videos with sound beside the main polaroid: a file, or { href, cover } for one that opens elsewhere
        // (Instagram).
        events: [
          {
            name: "Charles River Conservancy", date: "09/21/24", note: { text: "Our first community service event: the Charles River Conservancy's annual Coast Sweep, cleaning up the riverbank at Magazine Beach Park in Cambridge.", row: 1, col: "4/5", drop: 40, x: -6 }, row: 1, col: "1/4", size: "big",
            photos: [{ src: "photos/sase-crc-1.jpg", alt: "Three volunteers with umbrellas and litter pickers by the Charles River in the rain", wide: true }],
          },
          { name: "Eboard 2024-25", row: 1, col: "5/7", size: "big", photos: [{ src: "photos/sase-eboard-2024.jpg", alt: "The 2024-25 SASE e-board under the Chinatown gate in Boston", focus: "50% 72%" }] },
          {
            name: "SASE National Convention", date: "10/09 to 10/12/24", note: { text: "The biggest Asian professional convention in the country came to Boston: four days of career fairs, workshops, panels and on-the-spot interviews.", row: 2, col: "1/4", drop: 295, side: "start", w: 17, x: 14 }, place: "Boston", row: 2, col: "1/7", size: "big", shuffle: true,
            photos: [
              { src: "photos/sase-nc24-sign.jpg", alt: "The BU chapter standing behind giant SASE letters at the convention", focus: "50% 68%" },
              { src: "photos/sase-nc24-fair.jpg", alt: "The convention's career fair floor from above, with a long line of students", wide: true },
              { src: "photos/sase-nc24-selfie.jpg", alt: "A night-time group selfie under the Chinatown gate" },
              { src: "photos/sase-nc24-booth.jpg", alt: "Two photo-booth strips from the convention" },
              { src: "photos/sase-nc24-group.jpg", alt: "The chapter in suits by the convention center windows", wide: true },
            ],
          },
          { name: "Habitat restoration", date: "10/20/24", note: { text: "A morning at Mass Audubon's Habitat, cutting back overgrowth and pulling invasive plants so local wildlife can thrive.", row: 3, col: "1/3", drop: 345, side: "start", w: 15, x: 30 }, row: 3, col: "1/3", stack: true,
            photos: [
              { src: "photos/sase-habitat-1.jpg", alt: "The volunteers with their tools and a herd of goats in front of autumn trees" },
              { src: "photos/sase-habitat-2.jpg", alt: "Two volunteers kneeling with a goat by its pen" },
              { src: "photos/sase-habitat-3.jpg", alt: "Volunteers wheeling barrows of tools down a path, a goat walking ahead" },
              { src: "photos/sase-habitat-4.jpg", alt: "Volunteers clearing brush in a meadow", wide: true },
              { src: "photos/sase-habitat-5.jpg", alt: "The group at lunch around a long table at a pizza place", wide: true },
            ] },
          { name: "Swabbing", date: "11/13/24", note: { text: "A Gift of Life table at BU Beach, raising awareness and registering students as potential donors for blood cancer patients.", row: 3, col: "3/5", drop: 340, side: "start", w: 16 }, row: 3, col: "3/5", drop: 30 },
          { name: "Meal prep", date: "11/23/24", note: { text: "With CommonCare at St. Peter's Church in Cambridge, we cooked, set up the dining room and packed meals for guests and take-home dinners.", row: 3, col: "5/7", drop: 312, w: 15 }, row: 3, col: "5/7", stack: true,
            photos: [
              { src: "photos/sase-meal-1.jpg", alt: "The meal prep volunteers standing together in a hall", wide: true },
              { src: "photos/sase-meal-2.jpg", alt: "Pork belly braising in a pot on the stove" },
              { src: "photos/sase-meal-3.jpg", alt: "The finished braised pork belly in a green bowl" },
            ] },
          { name: "50/50 raffle (with Theta Tau)", date: "04/15/25", note: { text: "With Theta Tau, we ran the Boston Bruins Foundation's 50/50 raffle at TD Garden on game night.", row: 4, col: "5/7", drop: 50, side: "start", w: 14 }, row: 4, col: "1/5", size: "big", shuffle: true, before: 1,
            photos: [
              { src: "photos/sase-raffle-main.jpg", alt: "The volunteers in the tunnel above the ice at TD Garden, under the Bruins banners" },
              { src: "photos/sase-raffle-left.jpg", alt: "A selfie with a raffle sign and an usher" },
              { src: "photos/sase-raffle-right.jpg", alt: "Two volunteers with a Bruins fan dressed as the pope" },
            ],
            behind: [
              { src: "photos/sase-raffle-back-1.jpg", alt: "Four volunteers holding up raffle signs outside the team shop" },
              { src: "photos/sase-raffle-back-2.jpg", alt: "Volunteers in orange vests with raffle signs by the pizzeria" },
              { src: "photos/sase-raffle-back-3.jpg", alt: "Two fans holding up long strips of raffle tickets", wide: true },
              { src: "photos/sase-raffle-back-4.jpg", alt: "The volunteers on the concourse, from above" },
            ] },
          { name: "Eboard 2025-26", row: 4, col: "5/7", drop: 226, size: "big", photos: [{ src: "photos/sase-eboard-2025.jpg", alt: "The 2025-26 SASE e-board in suits on the steps of a stone building" }] },      // under the raffle, in a row of its own
          { name: "Habitat restoration 2", date: "09/20/25", note: { text: "Back at Mass Audubon's Habitat to clear overgrowth and invasive plants, helped by its Nigerian dwarf goats, then lunch together on Leonard Street.", row: 4, col: "3/5", drop: 420, side: "start", w: 16, x: 30 }, row: 4, col: "1/3", drop: 370, stack: true,
            photos: [
              { src: "photos/sase-habitat2-1.jpg", alt: "The volunteers crouched in a meadow behind their loppers, under tall trees" },
              { src: "photos/sase-habitat2-2.jpg", alt: "A volunteer petting a goat in its shed" },
              { src: "photos/sase-habitat2-3.jpg", alt: "A volunteer wheeling a barrow of cut brush down an overgrown path" },
              { src: "photos/sase-habitat2-4.jpg", alt: "Three volunteers with a trash bag and loppers in tall grass" },
              { src: "photos/sase-habitat2-5.jpg", alt: "The group at lunch around a long table under orange lanterns", wide: true },
            ] },
          { name: "SASE National Convention", date: "10/02 to 10/04/25", note: { text: "Nationals moved to Pittsburgh: three days of networking with top companies, career workshops and panels, and on-the-spot interviews.", row: 5, col: "1/4", drop: 275, side: "start", w: 13.5, x: 14 }, place: "Pittsburgh", row: 5, col: "1/7", size: "big", shuffle: true, before: 2,
            photos: [
              { src: "photos/sase-nc25-main.jpg", alt: "Ten members in suits on a rooftop in Pittsburgh, towers behind them" },
              { src: "photos/sase-nc25-group.jpg", alt: "The whole group with their badges and tote bags in the convention centre", wide: true },
              { src: "photos/sase-nc25-four.jpg", alt: "Four members making the SASE hand sign", wide: true },
            ],
            behind: [
              { src: "photos/sase-nc25-strips.jpg", alt: "Members leaning over a table to look at their photo-booth strips" },
              { src: "photos/sase-nc25-fair.jpg", alt: "Members talking with recruiters at the career fair" },
              { src: "photos/sase-nc25-work.jpg", alt: "Members working on laptops and tablets at a table in the main hall", wide: true },
            ],
            // Too long to host: each opens on Instagram, its cover shown here.
            vlogs: [
              { href: "https://www.instagram.com/p/DPYrU-yDntg/", cover: "photos/sase-nc25-vlog-1.jpg" },
              { href: "https://www.instagram.com/p/DPZ6cAiDg5Q/", cover: "photos/sase-nc25-vlog-2.jpg" },
              { href: "https://www.instagram.com/p/DPcMO6yDP8n/", cover: "photos/sase-nc25-vlog-3.jpg" },
            ] },
          { name: "Habitat restoration 3", date: "03/21/26", note: { text: "A spring afternoon at Habitat Sanctuary in Belmont, restoring the land alongside a herd of Nigerian dwarf goats.", row: 6, col: "3/5", drop: 40, side: "start", w: 15, x: 30 }, row: 6, col: "1/3", stack: true,
            photos: [
              { src: "photos/sase-habitat3-1.jpg", alt: "The volunteers with a crowd of goats on the deck outside the greenhouse", wide: true },
              { src: "photos/sase-habitat3-2.jpg", alt: "Volunteers brushing a black goat standing on a box", wide: true },
              { src: "photos/sase-habitat3-3.jpg", alt: "Volunteers hauling a tarp full of cut branches through the woods", wide: true },
              { src: "photos/sase-habitat3-4.jpg", alt: "Two volunteers fixing a wooden board while others stand by with rakes" },
              { src: "photos/sase-habitat3-5.jpg", alt: "A volunteer petting a black goat among the group", wide: true },
            ] },
          { name: "Cat Connection", date: "Weekly, year round", note: { text: "Our weekly visit to The Cat Connection shelter: feeding the cats, cleaning up after them and giving them the attention they deserve.", row: 6, col: "3/5", drop: 175, side: "end", w: 16.5, x: -12 }, row: 6, col: "5/7", stack: true,
            photos: [
              { src: "photos/sase-cats-1.jpg", alt: "Two volunteers in gloves playing with cats on the floor" },
              { src: "photos/sase-cats-2.jpg", alt: "A black and white cat sniffing a volunteer's hand" },
              { src: "photos/sase-cats-3.jpg", alt: "A volunteer petting a black cat on a cat tree" },
              { src: "photos/sase-cats-4.jpg", alt: "Volunteers feeding a tabby cat treats", wide: true },
              { src: "photos/sase-cats-5.jpg", alt: "A cat's nose right up against the camera" },
            ] },
          { name: "SASE National Convention", date: "10/01 to 10/03/26", note: { text: "Nationals, now called STEM Connect, came to Seattle: workshops with industry leaders, a nationwide hackathon and on-the-spot job offers.", row: 7, col: "1/4", drop: 284, side: "start", w: 15.5, x: 14 }, place: "Seattle", row: 7, col: "1/7", size: "big", shuffle: true, before: 2,
            photos: [
              { src: "photos/sase-nc26-main.jpg", alt: "The chapter in suits on a stairway among tall plants", wide: true },
              { src: "photos/sase-nc26-group.jpg", alt: "The chapter in front of a rock fountain at Convention Place", wide: true },
              { src: "photos/sase-nc26-podium.jpg", alt: "A member speaking at a podium" },
              { src: "photos/sase-nc26-award.jpg", alt: "A member holding the SASE Inspire Award plaque for most influential chapter" },
              { src: "photos/sase-nc26-stage.jpg", alt: "Two members shaking hands on stage" },
            ],
            behind: [
              { src: "photos/sase-nc26-strip.jpg", alt: "A photo-booth strip of five members pulling faces" },
              { src: "photos/sase-nc26-table.jpg", alt: "Members at a round table with their laptops" },
            ] },
        ],
      },
      {
        company: "Theta Tau", team: "Professional fraternity", role: "Professional Development & JEDI Chair", dates: "2025 to 2027",
        // A scrapbook like SASE's (see there for the fields). Fewer events, so the panel, the biggest, spreads over two
        // rows. The social pictures (winter formal, big little family) fill out the rest.
        // TODO: dates from Jerry.
        events: [
          { name: "Professional development panel", note: { text: "Our professional development panel: senior engineers talking careers, internships and research, then a mixer to chat one-on-one with brothers.", row: 1, col: "1/3", drop: 335, side: "start", w: 13.5, x: 14 }, row: 1, col: "1/7", size: "big", shuffle: true, before: 2,
            photos: [
              { src: "photos/tt-panel-main.jpg", alt: "The whole room after the panel, cans raised, under a slide of the five panelists" },
              { src: "photos/tt-panel-1.jpg", alt: "Two guests drinking from their cans in front of the panelists slide" },
              { src: "photos/tt-panel-2.jpg", alt: "A guest at the podium with a can" },
              { src: "photos/tt-panel-3.jpg", alt: "Three members in blazers holding up their cans" },
              { src: "photos/tt-panel-4.jpg", alt: "A guest holding four cans under the panelists slide" },
            ],
          },
          { name: "Meet the panelists!", note: { text: "We landed Theta Tau's first-ever Celsius sponsorship for the panel, so everyone got free Celsius.", to: "more", row: 2, col: "5/7", drop: 318, side: "end", w: 14 }, row: 2, col: "1/7", size: "big", shuffle: true, before: 2,
            photos: [
              { src: "photos/tt-panel-seated.jpg", alt: "The five panelists in a row, cans raised, under the slide of their names and companies", wide: true },
              { src: "photos/tt-panel-5.jpg", alt: "Three guests with their cans by the pizza" },
              { src: "photos/tt-panel-6.jpg", alt: "A member talking with a panelist after the panel" },
            ],
            more: [
              { src: "photos/tt-panel-9.jpg", alt: "Two guests holding out their cans" },
              { src: "photos/tt-panel-10.jpg", alt: "A member in a suit holding two cans" },
              { src: "photos/tt-panel-11.jpg", alt: "A member holding a can and pointing to it" },
              { src: "photos/tt-panel-12.jpg", alt: "Guests talking in a group, cans in hand" },
              { src: "photos/tt-panel-13.jpg", alt: "Two guests with their cans beside the slide" },
              { src: "photos/tt-panel-14.jpg", alt: "A member holding a box of cans in front of the majors slide" },
            ],
          },
          { name: "50/50 raffle (with SASE)", date: "04/15/25", note: { text: "Our pledge class's community service event, which I organized with SASE: running the Boston Bruins Foundation's 50/50 raffle at TD Garden on game night, raising over $10,000 for the foundation.", row: 3, col: "1/5", drop: 505, w: 27 }, row: 3, col: "1/5", size: "big", shuffle: true, around: true,
            photos: [
              { src: "photos/sase-raffle-main.jpg", alt: "The volunteers in the tunnel above the ice at TD Garden, under the Bruins banners" },
              { src: "photos/tt-raffle-1.jpg", alt: "The whole group in a row against the LEGENDS wall at TD Garden", wide: true },
              { src: "photos/tt-raffle-2.jpg", alt: "The group making the Theta Tau sign with their hands in the concourse", wide: true },
              { src: "photos/tt-raffle-3.jpg", alt: "Four volunteers in raffle vests with the ticket signs outside the team store" },
              { src: "photos/sase-raffle-left.jpg", alt: "A selfie with a raffle sign and an usher", wide: true },
              { src: "photos/tt-raffle-5.jpg", alt: "A selfie with two fans holding up long strips of raffle tickets", wide: true },
              { src: "photos/tt-raffle-4.jpg", alt: "Six volunteers with raffle signs by the pizzeria" },
            ],
          },
          { name: "Big little family", row: 3, col: "5/7", drop: 160, photos: [{ src: "photos/tt-family.jpg", alt: "Seven of the family on the floor of a classroom, glasses raised", wide: true }] },
          { name: "Winter formal", row: 4, col: "1/7", size: "big", shuffle: true,
            photos: [
              { src: "photos/tt-formal-1.jpg", alt: "Six friends dressed up on the boat, plates of food in hand", wide: true },
              { src: "photos/tt-formal-2.jpg", alt: "Six friends dressed up under string lights and a cat poster", wide: true },
            ],
          },
        ],
      },
    ],
  },

  // Each skill is a block you can push and climb, and both lists are on the About page. The pile is a triangle when it has 4, 9 or 16;
  // the loose ones lie around it (there is room for 9).
  skills: {
    sign: "Skills",
    pile: { title: "Aerospace and CFD", items: ["Fluent", "ANSYS Mesh", "ANSYS Mech", "Pointwise", "Actran", "XFOIL", "OpenVSP", "CHARM", "MATLAB"] },
    loose: { title: "Software and hardware", items: ["SolidWorks", "JavaScript", "3D printing", "Milling", "Lathe", "Soldering", "Circuits", "Laser cutting", "GD&T"] },
  },

  contact: {
    sign: "Contact",
    title: "Say hello",
    body: ["Email is the best way to reach me."],
    // The form writes to this address: Send opens the visitor's own email app with it filled in.
    email: "jerryj@bu.edu",
    // Shown as icons under the form (`icon`: linkedin or github).
    links: [
      { label: "LinkedIn", url: "https://www.linkedin.com/in/jerry-jiang-a38127285", icon: "linkedin" },
      { label: "GitHub", url: "https://github.com/jerryjiang6255", icon: "github" },
    ],
  },

  // The resume: the page in front of the drawer while every folder is filed. Its copy here has no phone number.
  resume: { title: "Resume", pdf: "papers/jerry-jiang-resume.pdf", page: "papers/jerry-jiang-resume.png" },

  // Shown to anyone who makes the leap to the little island.
  secret: "You found the edge of the page.",
};
