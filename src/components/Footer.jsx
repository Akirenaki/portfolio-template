import { profile } from "../data/profile";
import { SocialLinks } from "./SocialLinks";
import { VisitorCount } from "./VisitorCount";
import { InfoTooltip } from "./InfoTooltip";
import { HeimarmeneFooterButton } from "./companion/HeimarmeneCompanion";

const LICENCE_NOTICE_URL = "https://github.com/YOUR-USERNAME/YOUR-REPO/blob/main/CONTENT-NOTICE.md";

// Plain-language summary of CONTENT-NOTICE.md. Keep the two in step.
const licenceSummary = (
  <>
    <span className="block">
      <strong>Free to reuse (MIT licence):</strong> the website’s source code. That covers the components, layout, styling and colour palette as written in code, plus the scripts and build configuration. Keep the copyright and MIT notice with any copy.
    </span>
    <span className="mt-1.5 block">
      <strong>All rights reserved:</strong> the essays and notes, work and project write-ups, About text, the CV, profile details, photographs, logo and credential images. Please do not copy, republish or redistribute them without permission.
    </span>
    <span className="mt-1.5 block">
      Brief quotation with credit is fine where the law allows it. Full details are in&nbsp;      
            <a
              href={LICENCE_NOTICE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-deep hover:underline"
            >
              CONTENT-NOTICE.md
            </a> in the repository.
    </span>
  </>
);

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-blush/70 px-5 py-10 md:px-8 print:hidden">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="text-sm text-ink-soft">
          <p>
            © {year} {profile.namePreferred} ({profile.nameLegal}).{" "}
            <InfoTooltip content={licenceSummary}>
              <span className="underline decoration-dotted underline-offset-4">
                Source code MIT; content all rights reserved.
              </span>
            </InfoTooltip>{" "}
          </p>
          {typeof __BUILD_DATE__ !== "undefined" && __BUILD_DATE__ && (
            <p className="mt-0.5 text-xs text-ink-soft">
              <InfoTooltip content="Based on the latest GitHub commit used to build this site. The date is shown as month/day/year, so 11/19/2026 means November 19, 2026.">
                Last Updated On: {new Date(__BUILD_DATE__).toLocaleString()}
              </InfoTooltip>
            </p>
          )}
          <VisitorCount />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SocialLinks variant="compact" only={["email", "github", "linkedin"]} />
          <HeimarmeneFooterButton />
        </div>
      </div>
    </footer>
  );
}
