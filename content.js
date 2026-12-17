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

  // Every place is a tab in the notebook, with a smaller tab for each entry. Any entry can have these:
  //   photos: ["photos/a.jpg", { src: "photos/b.jpg", caption: "Sunset" }]
  //   pages: [{ title: "Japan", body: ["A line or two."] }, { title: "Peru" }]
  // Videos go in `photos` too (.mp4, .mov or .webm). `pages` follow the entry, which gets a button for each.
  // A page only needs a `title`. It can also have `meta` (a small line under it), `body`, `points`, `photos`,
  // `note`, `demo` and `code`. `tab` is a shorter name for the tab, if you want one.
  // The easy way to add pictures is the "Add pictures or videos" button: run python3 serve.py and open the page.

  about: {
    sign: "About",
    title: "About me",
    body: [
      "I'm a mechanical engineering student at Boston University, concentrating in aerospace with a minor in mathematics.",
      "Most of my work is about how air and exhaust move: rocket nozzles at Laminr, open fan noise at GE Aerospace, and rotor aerodynamics in a NASA-funded research lab. Outside of work I write my own flow solvers and help build rockets with the BU Rocket Propulsion Group.",
      "I'm also part of Theta Tau and SASE.",
    ],
    interests: [                                  // TODO: a few words on each, then remove the note
      { name: "Rock climbing", body: ["I climb, and I set routes with FitRec Climbing."] },
      { name: "Photography", body: [], note: "More to come." },
      { name: "Traveling", body: [], note: "More to come." },      // a page per country goes in `pages`
      { name: "Cooking", body: [], note: "More to come." },
    ],
  },

  // One easel per project, up to 6.
  // sketch: what is drawn on the easel: "airfoil", "rocket", "nozzle", "browser", "phone", "chart", "game", "robot" or "mountain"
  projects: {
    sign: "Projects",
    items: [
      {
        name: "Browser CFD solver", year: "Jul 2026 to now", sketch: "airfoil",
        summary: "A 2D Lattice Boltzmann flow solver that runs in the browser. Draw any shape and watch the air move around it in real time, with no meshing.",
        points: [
          "Lift and drag for a NACA 0012 airfoil agree with XFOIL within 5% for incompressible flow.",
          "Real-time turbulence modeling (Smagorinsky and WALE LES) for unsteady, transitional flow.",
          "Replaced the basic BGK collision step with a two-relaxation-time one for better stability and accuracy.",
        ],
        tags: ["JavaScript", "CFD"], demo: "", code: "",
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
        summary: "A rocket engine nozzle, taken from concept review to hot fire.",
        points: [
          "Led a team of 4 to hot fire the nozzle. Its 80% bell gives a calculated specific impulse of 274.41 s at optimal altitude and 34.98 N of thrust.",
          "Designed the nozzle in SolidWorks, with CAD and FEA to the NASA-STD-5005D safety standard and a yield strength of 5.192e+03 psi to withstand the internal pressure of hot fire testing.",
          "Used engineering feedback from CoDR and PDR to refine the nozzle, so the CDR presented a finished design ready for fabrication and testing.",
        ],
        tags: ["SolidWorks", "FEA", "Propulsion"], demo: "", code: "",
      },
    ],
  },

  // One plinth in front of the tower per job, up to 5. Newest first: it ends up on the right.
  // gear: what the job lets you equip: "nozzle", "fan" or "hypersonic" (see src/gear.js). It also picks what stands on the plinth
  experience: {
    sign: "Internships",
    items: [
      {
        company: "Specter Aerospace", role: "", dates: "", gear: "hypersonic",
        points: [],                               // TODO: add your role, dates and what you did
        note: "Details coming soon.",
      },
      {
        company: "GE Aerospace", role: "Engines Intern, Aerodynamic Acoustics", dates: "May to Aug 2026", gear: "fan",
        points: [
          "Wrote best-practice ANSYS meshing and Fluent workflows for fan noise simulations on the RISE Open Fan program.",
          "Ran a nearfield domain study in Actran for an advanced ducted engine, measuring how boundary placement changes noise predictions.",
          "Built and validated a new standard method for atmospheric sound absorption, checked against real engine data.",
        ],
      },
      {
        company: "Laminr", role: "Propulsion and Thermal Engineer", dates: "Sep 2025 to now", gear: "nozzle",
        points: [
          "Designed 16 nozzle configurations for an altitude-adaptive rocket nozzle.",
          "Ran 10 ANSYS Fluent simulations, from sea level up to 65 km, to build full thrust profiles.",
          "Led a team of engineers in setting up a CFD workflow that picks the right level of detail for each question.",
          "Built a nozzle heat transfer model that cut prediction error from about 25% to 10–15%.",
        ],
      },
    ],
  },

  education: {
    sign: "School",
    building: "BU Center for Computing & Data Sciences",   // shown if you climb to the roof
    items: [
      {
        company: "Boston University", role: "B.S. Mechanical Engineering, Aerospace concentration", dates: "graduating Jan 2028",
        points: ["Minor in Mathematics. GPA 3.6."],
        // Each course is a constellation behind the school, and opens when clicked. There is room for 5.
        // `stars` picks its shape: airfoil, nozzle, plane, flame or shock (see src/sky.js).
        courses: [
          { name: "Aerodynamics", stars: "airfoil", about: "How moving air creates lift and drag on wings and bodies." },
          { name: "Compressible Flow", stars: "nozzle", about: "Gas moving fast enough for its density to change, as it does in nozzles and jet engines." },
          { name: "Aircraft Design", stars: "plane", about: "Turning a mission into an aircraft: sizing, weight, performance and stability." },
          { name: "Heat Transfer", stars: "flame", about: "How heat moves through solids, fluids and empty space." },
          { name: "Shock Theory", stars: "shock", about: "The sudden jumps in pressure, temperature and density that form when flow goes supersonic." },
        ],
      },
    ],
  },

  // Everything here opens from the wind tunnel.
  research: {
    sign: "Research",
    ride: {                                       // the one you can fly, off the edge beside it
      name: "eVTOL", from: "NASA ULI research",
    },
    items: [
      {
        tab: "NASA ULI", company: "NASA ULI, BU Unsteady Fluid Mechanics and Acoustics Lab", role: "Research Assistant", dates: "May 2025 to now",
        points: [
          "Ran over 100 rotor simulations in CHARM for urban air mobility vehicles.",
          "Validated airfoil data in XFOIL, cutting discrepancies with CFD by 30%.",
          "Worked with 6 institutional research teams, and became the first undergraduate co-author on the resulting peer-reviewed publication.",
        ],
      },
      {
        company: "Atomic Membranes Lab", role: "", dates: "",
        points: [],                               // TODO: add your role, dates and what you did
        note: "Details coming soon.",
      },
    ],
  },

  leadership: {
    sign: "Leadership",
    items: [                                      // TODO: add dates and points, then remove each note
      { company: "SASE", role: "Community Service Chair", dates: "", points: [], note: "More to come." },
      { company: "Theta Tau", role: "Professional Development and JEDI", dates: "", points: [], note: "More to come." },
      { company: "FitRec Climbing", role: "Routesetting", dates: "", points: [], note: "More to come." },
    ],
  },

  // Each skill is a block you can push and climb. The pile is a triangle when it has 4, 9 or 16;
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
    links: [
      { label: "jerryj@bu.edu", url: "mailto:jerryj@bu.edu" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/jerry-jiang-a38127285" },
      { label: "GitHub", url: "https://github.com/jerryjiang6255" },
    ],
  },

  // Shown to anyone who makes the leap to the little island.
  secret: "You found the edge of the page.",
};
