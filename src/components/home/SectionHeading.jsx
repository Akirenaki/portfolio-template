// A heading whose letters can assemble (see home.css). Without the script that
// marks the section as seen, the letters are simply there.
export function SectionHeading({ id, children }) {
  let i = 0;
  return (
    <h2 id={id} className="home-heading" aria-label={children}>
      {children.split(" ").map((word, w) => (
        <span key={w} aria-hidden="true">
          {w > 0 && " "}
          <span className="inline-block whitespace-nowrap">
            {[...word].map((letter, l) => (
              <span key={l} className="letter" style={{ "--i": i++ }}>
                {letter}
              </span>
            ))}
          </span>
        </span>
      ))}
    </h2>
  );
}
