// Section id -> the Hydra star that links to it (an index into HYDRA_STARS).
// `above` puts the label over its star in the phone top bar, where it would
// otherwise run into a neighbour.
export const SECTIONS = [
  { id: "home", label: "Home", star: 0 },
  { id: "works", label: "Works", star: 6 },
  { id: "awards", label: "Awards", star: 8, above: true },
  { id: "writing", label: "Writing", star: 9, above: true },
  { id: "stack", label: "Tech stack", star: 10 },
  { id: "experience", label: "Experience", star: 12 },
  { id: "education", label: "Education", star: 13, above: true },
  { id: "certifications", label: "Certifications", star: 15 },
  { id: "contact", label: "Contact", star: 16 },
];

export const starRadius = (mag) => Math.max(2.5, (5.2 - mag) * 2.1);
