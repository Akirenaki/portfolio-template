// Which filter chips stay on screen when a row is collapsed.
//
// Each chip is { width, family, ownLine, keep }. Chips of one family (a parent
// tag and its children) are next to each other; `ownLine` families start and end
// a line of their own; `keep` chips (selected ones) are always shown.

export function lineCount(chips, rowWidth, gap) {
  let lines = 0;
  let used = 0;
  let previous = null;
  for (const chip of chips) {
    const breaks = previous && previous.family !== chip.family && (previous.ownLine || chip.ownLine);
    if (!previous || breaks || used + gap + chip.width > rowWidth + 0.5) {
      lines += 1;
      used = chip.width;
    } else {
      used += gap + chip.width;
    }
    previous = chip;
  }
  return lines;
}

// Returns one boolean per chip. Shows the longest run of whole families from the
// start that fits in `maxLines`, plus every family holding a `keep` chip. Only
// if not even the first family fits is it cut part-way, parent first.
export function fitChips(chips, rowWidth, gap, maxLines = 2) {
  const kept = new Set(chips.filter((c) => c.keep).map((c) => c.family));
  const show = (n) => chips.map((chip, i) => i < n || kept.has(chip.family));
  const fits = (n) => {
    const visible = show(n);
    return lineCount(chips.filter((_, i) => visible[i]), rowWidth, gap) <= maxLines;
  };
  const ends = chips.flatMap((chip, i) => (chips[i + 1]?.family !== chip.family ? [i + 1] : []));
  for (let i = ends.length - 1; i >= 0; i -= 1) if (fits(ends[i])) return show(ends[i]);
  for (let n = (ends[0] ?? 0) - 1; n > 0; n -= 1) if (fits(n)) return show(n);
  return show(0);
}
