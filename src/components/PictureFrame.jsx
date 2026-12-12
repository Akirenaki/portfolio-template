import { PlaceholderImage } from "./PlaceholderMedia";

// A picture frame built from real elements and CSS, wrapped around an image.
// It used to be drawn into each crest's SVG file, which meant the frame could
// not be restyled without editing paths by hand, and it was rasterised along
// with the crest. Now the crest SVGs hold only the artwork (square, 186 x 186
// viewBox) and the frame lives in index.css under ".picture-frame".
//
// The frame has no size of its own: it fills whatever width the caller gives
// it (for example "w-36") and everything inside scales to match, because the
// CSS measures the moulding and mat in container-query units. The result is
// always square, so pass a square image.
//
// Structure, outside in:
//   .picture-frame            sets the measuring unit
//   .picture-frame__moulding  the dark bevelled wood, with a thin blush ring inside it
//   .picture-frame__mat       the pale mat, bevelled, with a shadow on the image's top and left edges
//   <PlaceholderImage>        the artwork (keeps lazy loading and the missing-file fallback)
export function PictureFrame({ src, alt, className = "" }) {
  return (
    <div className={`picture-frame ${className}`}>
      <div className="picture-frame__moulding">
        <div className="picture-frame__mat">
          <PlaceholderImage src={src} alt={alt} aspect="1/1" />
        </div>
      </div>
    </div>
  );
}
