import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { projects } from "../data/projects.js";
import { workHref } from "./tools.js";
import { DEFAULT_STATE, EMPTY_SELECTION, GROUPS, countFor, optionsFor, paramsFromState, stateFromParams, visibleProjects } from "./work-filter.js";

const options = optionsFor(projects);
const read = (query, opts = options) => stateFromParams(new URLSearchParams(query), opts);
const roundTrip = (state) => read(paramsFromState(state).toString());

describe("/work address", () => {
  it("is empty for the default view", () => {
    assert.equal(paramsFromState(DEFAULT_STATE).toString(), "");
    assert.deepEqual(read(""), DEFAULT_STATE);
  });
  it("round-trips every option of every group", () => {
    for (const { key } of GROUPS) {
      for (const option of options[key]) {
        const state = { ...DEFAULT_STATE, selected: { ...EMPTY_SELECTION, [key]: [option] } };
        assert.deepEqual(roundTrip(state), state, `${key}=${option}`);
      }
    }
  });
  it("round-trips everything at once, with a non-default order", () => {
    const state = { selected: options, orderBy: "title", direction: "desc" };
    assert.deepEqual(roundTrip(state), state);
  });
  it("writes order and direction only when they differ from the default", () => {
    const write = (orderBy, direction) => paramsFromState({ ...DEFAULT_STATE, orderBy, direction }).toString();
    assert.equal(write("scale", "desc"), "");
    assert.equal(write("scale", "asc"), "direction=asc");
    assert.equal(write("title", "asc"), "order=title");
    assert.equal(write("title", "desc"), "order=title&direction=desc");
  });
  it("matches any case and ignores what it does not know", () => {
    assert.deepEqual(read("scale=FLAGSHIP&scale=flagship&scale=huge&colour=red&order=size&direction=up&Domain=x"), {
      ...DEFAULT_STATE,
      selected: { ...EMPTY_SELECTION, scale: ["Flagship"] },
    });
  });
  it("reads the links workHref makes", () => {
    const framework = options.framework[0];
    assert.deepEqual(read(workHref({ framework: [framework] }).split("?")[1]).selected.framework, [framework]);
  });
});

describe("fifty projects", () => {
  const many = Array.from({ length: 50 }, (_, i) => ({
    slug: `p${i}`,
    title: `Project ${String(i).padStart(2, "0")}`,
    scale: ["mini", "standard", "flagship"][i % 3],
    filters: { domain: [`Domain ${i % 12}`, "Shared"], type: ["Web App"], framework: [], language: i % 2 ? ["C++"] : ["C"], tool: [`Tool ${i}`] },
    links: { demo: i % 5 ? null : "https://example.com", repo: null },
  }));
  const all = optionsFor(many);
  const state = (selected, rest) => ({ ...DEFAULT_STATE, ...rest, selected: { ...EMPTY_SELECTION, ...selected } });

  it("orders options by use, then name", () => {
    assert.equal(all.domain[0], "Shared");
    assert.deepEqual(all.domain.slice(1, 3), ["Domain 0", "Domain 1"]);
    assert.equal(all.tool.length, 50);
  });
  it("filters with OR inside a group and AND across groups", () => {
    assert.equal(visibleProjects(many, state({})).length, 50);
    assert.equal(visibleProjects(many, state({ language: ["C++"] })).length, 25);
    assert.equal(visibleProjects(many, state({ language: ["C++", "C"] })).length, 50);
    assert.equal(visibleProjects(many, state({ language: ["C"], live: ["Yes"] })).length, 5);
    assert.equal(countFor(many, "language", "C", state({ live: ["Yes"], language: ["C++"] }).selected), 5);
    assert.deepEqual(read("language=c-plus-plus&tool=tool-49", all).selected.tool, ["Tool 49"]);
  });
  it("orders all of them", () => {
    const sorted = visibleProjects(many, state({}, { orderBy: "title", direction: "asc" }));
    assert.deepEqual([sorted[0].slug, sorted[49].slug], ["p0", "p49"]);
    assert.equal(visibleProjects(many, state({}))[0].scale, "flagship");
  });
});
