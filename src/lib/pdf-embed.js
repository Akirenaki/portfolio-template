// Whether a device can be expected to show a PDF inline in an <iframe>, used by
// components/DocumentBody.jsx. Plain JavaScript with no imports so it can be tested
// under `node --test`.
//
// Two conditions must both hold:
//   - navigator.pdfViewerEnabled is true: the browser says it has a built-in PDF
//     viewer. Missing (older browsers) or false (Chrome for Android, as far as is
//     known, and desktop browsers with the viewer turned off) counts as "no".
//   - (pointer: fine): a mouse or trackpad is the primary pointer. iOS Safari reports
//     a viewer but, as far as is known, shows only the first page of a PDF in an
//     iframe; a touch-first device is therefore sent to the download notice as well.
// Anything uncertain falls back to the notice, which is always safe.
export function canEmbedPdf(win) {
  if (!win?.navigator || typeof win.matchMedia !== "function") return false;
  if (win.navigator.pdfViewerEnabled !== true) return false;
  return win.matchMedia("(pointer: fine)").matches === true;
}
