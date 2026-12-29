import { test } from "node:test";
import assert from "node:assert/strict";
import { getProjectSourceCodes, projects } from "../data/projects.js";
import { awards, certifications, testScores } from "../data/awards.js";
import { experience } from "../data/experience.js";
import { profile } from "../data/profile.js";
import { cvCredential, cvProfile, formatCvDate } from "../data/cv.js";

// The printable CV reads each record's own inCV and CV* fields directly, so
// these tests check that the records are complete enough to print.

const nonEmpty = (value) => typeof value === "string" && value.trim() !== "";
const nonEmptyList = (value) => Array.isArray(value) && value.length > 0 && value.every(nonEmpty);
const allRoles = experience.flatMap((role) => [role, ...(role.children ?? [])]);

test("CV keeps the preferred display name and exposes the legal name", () => {
  assert.equal(cvProfile.displayName, profile.namePreferred);
  assert.equal(cvProfile.legalName, profile.nameLegal);
});

test("a project can expose multiple labelled source code links", () => {
  const project = {
    sourceCodes: [
      { label: "First project", url: "https://github.com/example/first" },
      { label: "Second project", url: "https://github.com/example/second" },
    ],
    links: { repo: null },
  };
  assert.deepEqual(getProjectSourceCodes(project), project.sourceCodes);
});

test("every record that can appear on the CV has a boolean inCV", () => {
  const records = { projects, experience: allRoles, awards, certifications, testScores, education: profile.education };
  for (const [name, list] of Object.entries(records)) {
    for (const record of list) {
      assert.equal(typeof record.inCV, "boolean", `${name}: ${record.title ?? record.name ?? record.institution} has no inCV`);
    }
  }
});

test("every project on the CV has a CVRole and a non-empty CVDescription", () => {
  for (const project of projects.filter((p) => p.inCV)) {
    assert.ok(nonEmpty(project.CVRole), `${project.slug} has no CVRole`);
    assert.ok(nonEmptyList(project.CVDescription), `${project.slug} has no CVDescription`);
  }
});

test("every project has a CVDescription list, which stays empty only while it is off the CV", () => {
  for (const project of projects) {
    assert.ok(Array.isArray(project.CVDescription), `${project.slug} has no CVDescription list`);
  }
});

test("every experience entry on the CV has a CVTitle and a non-empty CVDescription", () => {
  for (const role of allRoles.filter((r) => r.inCV)) {
    assert.ok(nonEmpty(role.CVTitle), `${role.title} has no CVTitle`);
    assert.ok(nonEmptyList(role.CVDescription), `${role.title} has no CVDescription`);
  }
});

test("a role whose children reach the CV names its group heading", () => {
  for (const role of experience.filter((r) => (r.children ?? []).some((c) => c.inCV))) {
    assert.ok(nonEmpty(role.CVGroupTitle), `${role.title} has CV children but no CVGroupTitle`);
  }
});

test("every education entry and test score has a CVDescription field", () => {
  for (const education of profile.education) {
    assert.ok(Array.isArray(education.CVDescription), `${education.institution} has no CVDescription list`);
  }
  for (const test of testScores) {
    assert.equal(typeof test.CVDescription, "string", `${test.name} has no CVDescription string`);
  }
});

test("every award on the CV has CV wording, and every award and certification on it has a credential", () => {
  for (const award of awards.filter((a) => a.inCV)) {
    assert.ok(nonEmpty(award.cv?.title) && nonEmpty(award.cv?.detail), `${award.title} has no cv title and detail`);
    assert.ok(cvCredential(award), `${award.title} has neither a credential ID nor a URL`);
  }
  for (const certification of certifications.filter((c) => c.inCV)) {
    assert.ok(cvCredential(certification), `${certification.title} has neither a credential ID nor a URL`);
  }
});

test("awards and certifications are listed newest first, which is the order the CV prints", () => {
  const key = (item) => {
    // A year on its own (no month on the certificate) counts as that year's latest.
    const [month, year] = item.date.includes(" ") ? item.date.split(" ") : ["Dec", item.date];
    return Number(year) * 12 + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Sept", "Oct", "Nov", "Dec"].indexOf(month);
  };
  for (const list of [awards, certifications]) {
    const keys = list.map(key);
    assert.deepEqual(keys, [...keys].sort((a, b) => b - a));
  }
});

test("a credential prints as its ID (linked when there is a URL), otherwise as its URL", () => {
  assert.deepEqual(cvCredential({ credentialId: "ABC-1", credentialUrl: "https://example.com/c/1" }), {
    label: "Credential ID",
    text: "ABC-1",
    url: "https://example.com/c/1",
  });
  assert.deepEqual(cvCredential({ credentialId: "ABC-1", credentialUrl: "" }), {
    label: "Credential ID",
    text: "ABC-1",
    url: null,
  });
  assert.deepEqual(cvCredential({ credentialId: "", credentialUrl: "https://www.example.com/learn/python" }), {
    label: "Credential",
    text: "example.com/learn/python",
    url: "https://www.example.com/learn/python",
  });
  assert.equal(cvCredential({ credentialId: "", credentialUrl: "" }), null);
  assert.equal(cvCredential({}), null);
});

test("CV dates use full month names and en dashes", () => {
  assert.equal(formatCvDate("Jun 2026 - Present"), "June 2026 – Present");
  assert.equal(formatCvDate("Sept 2026"), "September 2026");
});
