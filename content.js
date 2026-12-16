// ─────────────────────────────────────────────────────────────
//  This is the only file you need to edit to change the words.
//  Everything in the world (signs, easels, tower floors, skill
//  blocks) is built from what is written here.
// ─────────────────────────────────────────────────────────────

export default {
  // Written on the ground where you land.
  name: "Jerry Jiang",
  tagline: "aerospace engineering at Boston University",

  about: {
    sign: "About",
    title: "About me",
    body: [
      "I'm a mechanical engineering student at Boston University, concentrating in aerospace with a minor in mathematics.",
      "Most of my work is about how air and exhaust move: rocket nozzles at Laminr, open fan noise at GE Aerospace, and rotor aerodynamics in a NASA-funded research lab. Outside of work I write my own flow solvers and help build rockets with the BU Rocket Propulsion Group.",
      "I'm also part of Theta Tau and SASE.",
    ],
  },

  // One easel per project, up to 6.
  // sketch: what is drawn on the easel: "airfoil", "rocket", "browser", "phone", "chart", "game", "robot" or "mountain"
  projects: {
    sign: "Projects",
    title: "Projects",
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
    ],
  },

  // One tower floor per job, up to 5. Newest first: it ends up at the top.
  // gear: what the job lets you equip: "nozzle", "fan" or "hypersonic" (see src/gear.js)
  experience: {
    sign: "Work",
    title: "Work experience",
    intro: "Equip a job to change how you dash.",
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
    title: "School and research",
    items: [
      {
        company: "Boston University", role: "B.S. Mechanical Engineering, Aerospace concentration", dates: "graduating Jan 2028",
        points: ["Minor in Mathematics. GPA 3.6.", "Aerodynamics, Compressible Flow, Heat Transfer, Aircraft Design, Numerical Analysis."],
      },
      {
        company: "NASA ULI, BU Unsteady Fluid Mechanics and Acoustics Lab", role: "Research Assistant", dates: "May 2025 to now",
        points: [
          "Ran over 100 rotor simulations in CHARM for urban air mobility vehicles.",
          "Validated airfoil data in XFOIL, cutting discrepancies with CFD by 30%.",
          "Worked with 6 institutional research teams, and became the first undergraduate co-author on the resulting peer-reviewed publication.",
        ],
      },
    ],
  },

  // Each skill is a block you can climb. 4, 9 or 16 skills stack into a full pyramid.
  skills: {
    sign: "Skills",
    title: "Skills",
    items: ["Fluent", "ANSYS Mesh", "ANSYS Mech", "Actran", "Pointwise", "MATLAB", "OpenVSP", "JavaScript", "SolidWorks", "3D printing", "Milling", "Lathe", "Laser cutting", "GD&T", "Soldering", "Circuits"],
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
