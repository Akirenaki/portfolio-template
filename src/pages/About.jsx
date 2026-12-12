import { useEffect } from "react";
import { profile } from "../data/profile";
import { experience } from "../data/experience";
import { awards, certifications, technicalStack, testScores } from "../data/awards";
import { PlaceholderImage } from "../components/PlaceholderMedia";
import { PictureFrame } from "../components/PictureFrame";
import { InfoTooltip } from "../components/InfoTooltip";
import { ContentGate } from "../components/ContentGate";
import { LinkedText } from "../components/LinkedText";
import { useGlobalLocks } from "../components/useGlobalLocks";
import { buildMeta } from "../lib/seo";

const SECTIONS = [
  { id: "stack", label: "Technical stack" },
  { id: "education", label: "Education" },
  { id: "test-scores", label: "Test scores" },
  { id: "experience", label: "Experience" },
  { id: "awards", label: "Awards" },
];

// Runs during the prerender pass (and only then - see src/lib/seo.js),
// so these tags land in the static build/client/about/index.html file
// itself, not just applied client-side after the fact.
export function meta() {
  return buildMeta({
    title: "About & Credentials",
    description: `${profile.roleSummary}. Technical stack, education, test scores, experience, and awards.`,
    path: "/about",
  });
}

function RoleText({ role }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-medium text-ink">{role.title}</h3>
        <span className="text-sm text-ink-soft">{role.dateRange}</span>
      </div>
      <p className="text-sm text-ink-soft">{role.org}</p>
      <ul className="mt-2 flex flex-col gap-1.5 text-sm leading-relaxed text-ink-soft">
        {role.bullets.map((bullet, i) => (
          <li key={i} className="pl-4 -indent-4">
            <span className="mr-2 text-blush">–</span>
            {bullet}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Presentation principle for this page: every section shows its information in
// its own way (stack as grouped lists, education as framed crests beside the
// text, test scores as bars, experience as a timeline, awards as a list with
// images), but all of them share the same fonts, colours and spacing, so the
// page varies without reading as several pages stitched together. The framed
// education crests are the heaviest image treatment on purpose; the experience
// logos get only a hairline border (see the Experience block), because they are
// flat screenshots whose own background would otherwise melt into the page.
export function About() {
  const { onRead } = useGlobalLocks();

  useEffect(() => {
    onRead("about", "about");
  }, [onRead]);

  return (
    <section className="px-5 py-16 md:px-8 md:py-24">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-4xl font-medium text-ink">About &amp; Credentials</h1>

        {/* Background narrative */}
        <div className="mt-8 flex flex-col gap-4">
          {profile.bioParagraphs.map((para, i) => (
            <p key={i} className="leading-relaxed text-ink-soft">
              <LinkedText text={para} />
            </p>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-1 text-sm text-ink-soft">
          <span>{profile.location}</span>
          {profile.pronouns && (
            <span>
              <InfoTooltip content="Pronouns are listed in order of preference: she/they means she is preferred over they.">
                Pronouns: {profile.pronouns}
              </InfoTooltip>
            </span>
          )}
          <span className="flex gap-3">
            {profile.languages.map((l) => (
              <span key={l.name}>
                {l.name} <span className="text-ink-soft">({l.level})</span>
              </span>
            ))}
          </span>
        </div>

        {/* This page runs long (Technical stack -> Education -> Test scores ->
            Experience -> Awards, each with its own list of entries), so a jump nav earns
            its keep here in a way it wouldn't on the shorter pages. */}
        <nav aria-label="On this page" className="mt-10 flex flex-wrap gap-2 border-y border-blush/70 py-3">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-full border border-blush px-3.5 py-1.5 text-sm text-ink-soft transition-colors hover:border-accent-deep hover:text-accent-deep"
            >
              {s.label}
            </a>
          ))}
        </nav>

        {/* Technical stack */}
        <div id="stack" className="mt-16">
          <h2 className="font-display text-2xl font-medium text-ink">Technical stack</h2>
          <div className="mt-5 grid gap-8 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium uppercase tracking-wide text-ink-soft">Most Frequent</h3>
              <ul className="mt-3 flex flex-col gap-1.5 text-ink">
                {technicalStack.daily.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-medium uppercase tracking-wide text-ink-soft">Worked with</h3>
              <ul className="mt-3 flex flex-col gap-1.5 text-ink">
                {technicalStack.workedWith.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Certifications get a denser two-up grid rather than full-width
              rows - there are seven of them, they're supporting evidence
              rather than the main narrative, and the old layout gave each
              one as much vertical space as a whole Experience entry. */}
          <h3 className="mt-8 text-sm font-medium uppercase tracking-wide text-ink-soft">Certifications</h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {certifications.map((c) => {
              const card = (
                <div className="flex items-center gap-3 border border-blush/70 bg-surface p-3 transition-colors hover:border-accent-deep">
                  {c.image && (
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-sm border border-blush/50">
                      <PlaceholderImage src={c.image} alt={`${c.title} certificate`} aspect="1/1" className="w-full" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{c.title}</p>
                    <p className="truncate text-xs text-ink-soft">
                      {c.issuer} · {c.date}
                    </p>
                    {(c.credentialId || c.credentialUrl) && (
                      <p className="mt-0.5 break-all font-mono text-xs text-accent-deep">
                        {c.credentialId ? "Credential ID: " : "Credential URL: "}
                        {c.credentialId || c.credentialUrl}
                      </p>
                    )}
                  </div>
                </div>
              );
              return (
                <li key={c.title} className="min-w-0">
                  <ContentGate item={c} title={c.title}>
                    {c.credentialUrl ? (
                      <a href={c.credentialUrl} target="_blank" rel="noreferrer" aria-label={`Open credential for ${c.title}`}>
                        {card}
                      </a>
                    ) : (
                      card
                    )}
                  </ContentGate>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Education - current programme first, then completed courses. */}
        <div id="education" className="mt-16">
          <h2 className="font-display text-2xl font-medium text-ink">Education</h2>
          <div className="mt-5 flex flex-col gap-8">
            {profile.education.map((edu) => (
              <div key={edu.institution} className="flex flex-col gap-4 sm:flex-row">
                {edu.image && (
                  <PictureFrame
                    src={edu.image}
                    alt={`${edu.institution} crest`}
                    className="w-36 shrink-0 self-start"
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
        </div>

        {/* Test scores. Each score sits beside a bar sized to score / maximum so
            the result reads at a glance; the numbers carry the meaning, the bar
            is hidden from assistive technology. */}
        <div id="test-scores" className="mt-16">
          <h2 className="font-display text-2xl font-medium text-ink">Test scores</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {testScores.map((test) => (
              <li key={test.name} className="flex flex-col border border-blush/70 bg-surface p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-medium text-ink">{test.name}</h3>
                  <span className="text-sm text-ink-soft">{test.date}</span>
                </div>
                <p className="text-xs text-ink-soft">{test.fullName}</p>

                <p className="mt-4 font-display text-4xl font-medium leading-none text-accent-deep">
                  {test.value.toFixed(test.decimals)}
                  <span className="ml-2 text-base font-normal text-ink-soft">
                    / {test.max.toFixed(test.decimals)}
                  </span>
                </p>

                <dl className="mt-5 flex flex-col gap-3 border-t border-blush/70 pt-4 text-sm">
                  {test.sections.map((section) => (
                    <div key={section.label}>
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-ink-soft">{section.label}</dt>
                        <dd className="font-medium text-ink">
                          {section.value.toFixed(section.decimals)}
                          <span className="font-normal text-ink-soft"> / {section.max.toFixed(section.decimals)}</span>
                        </dd>
                      </div>
                      <div className="mt-1.5 h-1 w-full bg-blush/40" aria-hidden="true">
                        <div
                          className="h-full bg-accent-deep"
                          style={{ width: `${(section.value / section.max) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </div>

        {/* Experience - genuinely chronological, so a connecting line +
            marker per entry earns its place (unlike, say, numbering the tech
            stack, which isn't a sequence). */}
        <div id="experience" className="mt-16">
          <h2 className="font-display text-2xl font-medium text-ink">Experience</h2>
          <div className="relative mt-5">
            <div className="absolute bottom-2 left-[7px] top-2 w-px bg-blush" aria-hidden="true" />
            <div className="flex flex-col gap-8">
              {experience.map((role) => (
                <ContentGate key={role.title} item={role} title={role.title}>
                <div>
                  <div className="relative flex flex-col gap-4 pl-6 sm:flex-row sm:pl-8">
                    <span
                      className="absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-paper bg-accent-deep"
                      aria-hidden="true"
                    />
                    {role.image && (
                      <PlaceholderImage
                        src={role.image}
                        alt={`${role.title} at ${role.org}`}
                        aspect="4/3"
                        className="w-full shrink-0 rounded-sm border border-blush sm:w-36"
                      />
                    )}
                    <RoleText role={role} />
                  </div>
                  {/* Roles held within this one: an indented branch with a dashed
                      line and hollow markers, so they read as its children. */}
                  {role.children && (
                    <ul
                      className="relative ml-6 mt-6 flex flex-col gap-6 border-l border-dashed border-blush pl-5 sm:ml-8"
                      aria-label={`Roles within ${role.title}`}
                    >
                      {role.children.map((child) => (
                        <li key={child.title} className="relative">
                          <span
                            className="absolute -left-[26px] top-2 h-2.5 w-2.5 rounded-full border-2 border-accent-deep bg-paper"
                            aria-hidden="true"
                          />
                          <ContentGate item={child} title={child.title}>
                            <RoleText role={child} />
                          </ContentGate>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                </ContentGate>
              ))}
            </div>
          </div>
        </div>

        {/* Awards */}
        <div id="awards" className="mt-16">
          <h2 className="font-display text-2xl font-medium text-ink">Awards &amp; competitions</h2>
          <div className="mt-5 flex flex-col gap-6">
            {awards.map((award) => (
              <ContentGate key={award.title} item={award} title={award.title}>
              <div className="flex flex-col gap-4 sm:flex-row">
                {award.image && (
                  (award.imageLink || award.credentialUrl) ? (
                    <a
                      href={award.imageLink || award.credentialUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${award.imageLink ? "original image" : "credential"} for ${award.title}`}
                    >
                      <PlaceholderImage
                        src={award.image}
                        alt={`${award.title} award`}
                        aspect="4/3"
                        className="w-full shrink-0 rounded-sm sm:w-36"
                      />
                    </a>
                  ) : (
                    <PlaceholderImage
                      src={award.image}
                      alt={`${award.title} award`}
                      aspect="4/3"
                      className="w-full shrink-0 rounded-sm sm:w-36"
                    />
                  )
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="font-medium text-ink">{award.title}</h3>
                    <span className="text-sm text-ink-soft">{award.date}</span>
                  </div>
                  <p className="text-sm text-ink-soft">{award.issuer}</p>
                  {award.credentialUrl && (
                    <p className="mt-1 text-xs text-ink-soft">
                      {award.credentialId ? "Credential ID:" : "Credential URL:"}{" "}
                      <a
                        href={award.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="break-all font-mono text-accent-deep underline decoration-accent-deep/40 underline-offset-2 hover:brightness-90"
                      >
                        {award.credentialId || award.credentialUrl}
                      </a>
                    </p>
                  )}
                  {award.detail && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{award.detail}</p>}
                </div>
              </div>
              </ContentGate>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// Framework-mode route modules are resolved by their default export.
export default About;
