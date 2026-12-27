// What each homepage showcase shows. A project picks one with its `showcase`
// field (data/projects.js); `type` picks the component that draws it:
//   module-tour        frames of kind "cards", "figure" or "quiz", driven by scrolling
//   resolver-pipeline  a name followed through two services, playing by itself
//   flight-profile     a two-stage flight and landing, driven by scrolling
// TEMPLATE: everything below is made up. Replace it with your own, or remove
// the `showcase` field from a project to show its cover image instead.

// Flight paths in each drawing's own units: the start, two control points and
// the end of a curve. Each stage's second control point sits straight above its
// landing spot, so it comes down upright.
export const FLIGHT_LAYOUTS = {
  wide: {
    width: 560, height: 500, ground: 450, pad: 62,
    ascent: [[62, 396], [62, 300], [110, 215], [185, 165]],
    upper: [[185, 165], [290, 95], [482, 30], [482, 424]],
    booster: [[185, 165], [235, 132], [318, 140], [318, 412]],
  },
  narrow: {
    width: 360, height: 540, ground: 490, pad: 46,
    ascent: [[46, 436], [46, 345], [62, 262], [112, 205]],
    upper: [[112, 205], [170, 130], [305, 60], [305, 464]],
    booster: [[112, 205], [140, 178], [200, 170], [200, 452]],
  },
};

export const showcases = {
  "example-flight": {
    type: "flight-profile",
    label: "An example flight: lift-off, stage separation, then both stages landing",
    labels: { liftoff: "Lift-off", separation: "Stage separation", upper: "Upper stage", booster: "Booster", burn: "Landing burn" },
    note: "A made-up flight. State what your own result did and did not achieve.",
  },
  "example-pipeline": {
    type: "resolver-pipeline",
    label: "An example lookup through two made-up services",
    sparkle: ["#8b5cf6", "#f472b6", "#60a5fa"],
    inputLabel: "Search",
    input: "Example item",
    service: {
      name: "Name service",
      endpoints: [
        { url: "https://first.example.com/lookup", ok: false },
        { url: "https://second.example.com/lookup", ok: true },
      ],
      caveat: "Illustration only, not live server status.",
    },
    aliases: { sample: ["Example item", "EX-1", "Item 001"], count: "3 names" },
    batches: { name: "Batch", parts: [2, 1], unit: "names", note: "Sent one batch after another." },
    archive: "Records service",
    result: { name: "One record", note: "a placeholder result" },
    badge: "FOUND",
  },
};
