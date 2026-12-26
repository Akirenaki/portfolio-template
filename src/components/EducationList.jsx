// Education rows (crest, degree, description, bullets), shared by /about and the homepage.
import { profile } from "../data/profile";
import { PictureFrame } from "./PictureFrame";

export function EducationList({ crestClassName = "w-36", entries = profile.education }) {
  return (
    <div className="flex flex-col gap-8">
      {entries.map((edu) => (
        <div key={edu.institution} className="flex flex-col gap-4 sm:flex-row">
          {edu.image && (
            <PictureFrame
              src={edu.image}
              alt={`${edu.institution} crest`}
              className={`${crestClassName} shrink-0 self-start [&_img]:object-contain`}
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-medium text-ink">{edu.institution}</p>
            <p className="text-sm text-ink-soft">
              {edu.degree} · {edu.dateLabel}
            </p>
            {edu.description && (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{edu.description}</p>
            )}
            {edu.bullets && (
              <ul className="mt-2 flex flex-col gap-1.5 text-sm leading-relaxed text-ink-soft">
                {edu.bullets.map((bullet, i) => (
                  <li key={i} className="pl-4 -indent-4">
                    <span className="mr-2 text-blush">–</span>
                    {bullet}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
