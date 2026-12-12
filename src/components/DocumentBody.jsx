import { useEffect, useState } from "react";
import { SECTIONS } from "../data/writing";
import { canEmbedPdf } from "../lib/pdf-embed";
import { WritingEmblem } from "./WritingEmblem";

// The body of an entry page for a piece that has no Markdown text but does have a
// PDF (see `pdf.path` in data/writing.js). Used for documents whose layout Markdown
// cannot keep: cover pages, tables, page numbering.
//
// The server render and the first client render always show the notice, so the
// prerendered HTML (what crawlers and no-JavaScript visitors get) matches the first
// paint. After mount the device is checked (lib/pdf-embed.js); only a device that
// can be expected to show a PDF inline swaps the notice for the embedded PDF. A
// device that cannot keeps the notice, which carries a download button.
export function DocumentBody({ entry, pdfHref }) {
  const [embed, setEmbed] = useState(false);
  useEffect(() => {
    setEmbed(canEmbedPdf(window));
  }, []);

  return (
    <section
      aria-label="Full text (PDF)"
      className="mt-10 border-t border-blush pt-10 print:hidden"
    >
      {embed ? (
        <>
          <iframe
            src={`${pdfHref}#view=FitH`}
            title={`Full paper (PDF): ${entry.title}`}
            loading="lazy"
            className="h-[80vh] min-h-[480px] w-full border border-blush bg-surface"
          />
          <p className="mt-3 text-sm text-ink-soft">
            Not displaying properly?{" "}
            <a href={pdfHref} download className="text-accent-deep hover:underline">
              Download the PDF
            </a>
            .
          </p>
        </>
      ) : (
        <div className="flex flex-col items-center border border-blush bg-surface px-6 py-10 text-center md:px-10 md:py-12">
          <WritingEmblem id={SECTIONS[entry.section].emblem} size="panel" className="text-ink-soft" />
          <h2 className="mt-6 font-display text-[22px] font-medium text-ink">Read the full paper as a PDF</h2>
          <p className="mt-3 max-w-lg leading-relaxed text-ink-soft">
            This paper is a typeset document, with a cover page, tables and page numbering that plain
            text cannot keep, so it is offered as a PDF instead of as text on this page. The PDF may
            not display here on this device. Downloading it is the reliable way to read it.
          </p>
          <a
            href={pdfHref}
            download
            className="mt-6 inline-flex items-center rounded-full bg-accent-deep px-5 py-2 font-medium text-paper transition hover:brightness-90"
          >
            Download PDF
          </a>
        </div>
      )}
    </section>
  );
}
