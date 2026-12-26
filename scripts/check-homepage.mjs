// Run before each build: warns when a homepage section features too much, a
// motif is unknown, or project tags and stack lists disagree.
import { awards, certifications } from "../src/data/awards.js";
import { experience } from "../src/data/experience.js";
import { profile } from "../src/data/profile.js";
import { HOMEPAGE_MOTIFS, projects } from "../src/data/projects.js";
import { featuredWarnings, motifWarnings, onHome } from "../src/lib/homepage.js";
import { orbitWarnings } from "../src/lib/tools.js";

// Writing is not limited: its homepage section holds any number of entries.
const warnings = featuredWarnings({
  projects: projects.filter((p) => p.featured),
  awards: onHome(awards),
  certifications: onHome(certifications),
  experience: onHome(experience),
  education: onHome(profile.education),
});
warnings.push(...motifWarnings(projects, HOMEPAGE_MOTIFS), ...orbitWarnings());
for (const warning of warnings) {
  console.warn(process.env.GITHUB_ACTIONS ? `::warning::${warning}` : `Warning: ${warning}`);
}
