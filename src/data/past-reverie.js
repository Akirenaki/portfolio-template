// Ripples of Past Reverie: the extra questions behind the last divider in
// Heimarmene's Questions tab (components/companion/PastReverie.jsx).
//
// This is a passphrase-gated interface, NOT a security boundary. The site is
// static, so these records ship in the JavaScript bundle and a curious visitor
// can read them. The passphrase only decides whether the interface shows them.
//
// `access` holds public verification parameters only. The passphrase itself is
// never stored: `verifier` is what PBKDF2-HMAC-SHA-256 derives from its
// normalised form (lib/normalise-passphrase.js: case, spacing and punctuation
// ignored) with `salt`. Generate `salt`, `verifier` and `normalisation` locally
// with `node scripts/past-reverie-setup.mjs` (it prompts for the passphrase
// without echoing it and writes nothing to disk), then paste the printed lines
// below. If you change `iterations` or the normalisation rules, run the script
// again.
//
// Each ripple:
//   id        unique, lower-case kebab-case, and never the same as an id in
//             data/companion.js
//   question  the text on the button, and the visitor's side of the exchange
//   answer()  returns { text, links }, the same shape as data/companion.js.
//             `text` supports Markdown. A link is { label, to } for a page on this
//             site or { label, href } for an external address.
//   readFirst optional content lock, by id only (see lib/content-locks.js):
//               readFirst: {
//                 questions: [],  // ripple ids, or public question ids from companion.js
//                 writings: [],  // slugs from data/writing.js or personal-note ids
//                 work: [],      // project slugs or "work" for the Work index
//                 about: [],     // "about" for the About page
//                 sites: [],     // keys of data/lock-sites.js
//               }
//             Everything listed must be done before the ripple opens. A
//             question counts once picked; a writing, work or About page counts
//             when opened; a site counts when its link is clicked. Progress is
//             an honour system, lives in memory, and resets on reload.
//
// Ripples are independent of each other's answers: there is deliberately no
// `related` field. Locks are the only link between them.
// Run `node scripts/past-reverie-setup.mjs` to generate a new salt and verifier for a new passphrase, 
// then add new ripples to the `ripples` array. 
// The order of ripples in the array is the order they appear in the interface.

import { findContentLockProblems, findSiteProblems } from "../lib/content-locks.js";
import { LOCK_SITES } from "./lock-sites.js";
import { projects } from "./projects.js";

export const PAST_REVERIE = {
  // Not configured: the template ships no passphrase and no ripples. To use this
  // feature, run `node scripts/past-reverie-setup.mjs`, paste the printed salt,
  // verifier and normalisation here, and add ripples below.
  access: {
    algorithm: "PBKDF2",
    hash: "SHA-256",
    iterations: 600000,
    salt: "",
    verifier: "",
    normalisation: 1,
  },
  ripples: [],
};

export const RIPPLES_BY_ID = new Map(PAST_REVERIE.ripples.map((r) => [r.id, r]));

// ---- build-time validation ------------------------------------------------
// Runs whenever this module is loaded (build, tests), so a bad lock stops the
// build with a message instead of shipping a ripple that can never open.

(function validatePastReverie() {
  const problems = [
    ...findSiteProblems(LOCK_SITES),
    ...findContentLockProblems(PAST_REVERIE.ripples.map((ripple) => ({ ...ripple, kind: "question" })), {
      work: new Set([...projects.map((project) => project.slug), "work"]),
      about: new Set(["about"]),
      site: new Set(Object.keys(LOCK_SITES)),
    }),
  ];
  if (problems.length > 0) throw new Error(`past-reverie.js: ${problems.join("; ")}`);
})();
