import assert from "node:assert/strict";
import test from "node:test";
import { getGitHubPagesBase } from "./github-pages-base.js";

test("uses the root path for a user-site repository", () => {
  assert.equal(getGitHubPagesBase("owner/owner.github.io"), "");
});

test("uses the repository path for a project site", () => {
  assert.equal(getGitHubPagesBase("owner/portfolio-template"), "/portfolio-template");
});

test("uses the root path outside GitHub Actions", () => {
  assert.equal(getGitHubPagesBase(undefined), "");
});

test("rejects malformed repository names", () => {
  assert.throws(() => getGitHubPagesBase("portfolio-template"), /Invalid GITHUB_REPOSITORY/);
});
