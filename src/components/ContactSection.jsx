// The contact content, shared by /contact and the homepage so the links and the
// form exist once. Ids come from useId, so they never collide.
import { useId, useState } from "react";
import { PrintCVButton } from "./PrintCVButton";
import { SocialLinks } from "./SocialLinks";

// Formspree-backed contact form: submissions POST as JSON to your Formspree
// endpoint instead of building a mailto: link. Formspree handles validation,
// spam filtering, and email delivery on their side — no server code here.
//
// Setup: replace FORMSPREE_FORM_ID below with the ID from your Formspree
// dashboard (see the setup steps you were given alongside this patch).
const FORMSPREE_FORM_ID = "YOUR_FORMSPREE_FORM_ID"; // TEMPLATE: create a form at formspree.io
const FORMSPREE_ENDPOINT = `https://formspree.io/f/${FORMSPREE_FORM_ID}`;

const FIELDS = [
  { name: "name", label: "Name", type: "text" },
  { name: "email", label: "Your email", type: "email" },
  { name: "message", label: "Message", rows: 5 },
];

// `Heading` is the level of the main heading; the sub-headings sit below it.
export function ContactSection({ heading = null, groupHeading: Group = "h2" }) {
  const id = useId();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  // status: "idle" | "sending" | "success" | "error"
  const [status, setStatus] = useState("idle");

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("sending");

    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        setStatus("success");
        // Lets the homepage react (HydraRail); nothing else depends on it.
        window.dispatchEvent(new Event("contact:sent"));
        setForm({ name: "", email: "", message: "" });
      } else {
        setStatus("error");
      }
    } catch {
      // Network failure, ad blocker, offline, etc.
      setStatus("error");
    }
  }

  return (
    <div className="grid gap-16 md:grid-cols-2 [&>*]:min-w-0">
      <div>
        {heading}
        <p className="mt-4 leading-relaxed text-ink-soft">
          Open to research collaborations, project feedback, and casual conversation. Choose the contact route that fits.
        </p>

        <div className="mt-8 space-y-7">
          <div>
            <Group className="font-display text-xl font-medium text-ink">Professional inquiries</Group>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              For collaborations, opportunities, or project questions.
            </p>
            <SocialLinks only={["email", "linkedin", "github", "kaggle", "freecodecamp"]} className="mt-3 [&_a]:max-w-full [&_a]:break-all" />
          </div>

          <div>
            <Group className="font-display text-xl font-medium text-ink">Casual conversation</Group>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              For a friendly hello or a more informal chat.
            </p>
            <SocialLinks only={["whatsapp", "instagram", "hoyolab", "casualEmail"]} className="mt-3 [&_a]:max-w-full [&_a]:break-all" />
          </div>
        </div>

        <div className="mt-8 border-t border-blush/70 pt-6">
          <PrintCVButton variant="pill" />
        </div>
      </div>

      {status === "success" ? (
        <div role="status">
          <Group className="font-display text-2xl font-medium text-ink">Message sent</Group>
          <p className="mt-4 leading-relaxed text-ink-soft">
            Thanks for reaching out! I'll get back to you soon.
          </p>
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="mt-6 rounded-full border border-blush px-5 py-2.5 text-sm text-ink-soft transition-colors hover:border-accent-deep hover:text-accent-deep"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <Group className="font-display text-2xl font-medium text-ink">Send a professional inquiry</Group>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Use this form for collaborations, opportunities, or project feedback.
            </p>
          </div>
          {FIELDS.map(({ name, label, type, rows }) => {
            const Field = rows ? "textarea" : "input";
            return (
              <div key={name} className="flex flex-col gap-1.5">
                <label htmlFor={`${id}${name}`} className="text-sm text-ink-soft">
                  {label}
                </label>
                <Field
                  id={`${id}${name}`}
                  name={name}
                  type={type}
                  rows={rows}
                  required
                  value={form[name]}
                  onChange={handleChange}
                  className="border border-blush bg-surface px-3 py-2.5 text-ink outline-none focus:border-accent-deep focus:outline-2 focus:outline-accent-deep"
                />
              </div>
            );
          })}

          <button
            type="submit"
            disabled={status === "sending"}
            className="mt-2 self-start rounded-full bg-accent-deep px-6 py-3 text-sm font-medium text-paper transition hover:brightness-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "sending" ? "Sending…" : "Send message"}
          </button>

          {status === "error" && (
            <p role="alert" className="text-xs text-red-700">
              Something went wrong sending that. Please try again, or email me directly.
            </p>
          )}
          <p className="text-xs text-ink-soft">Sent directly through the form. No email client required.</p>
        </form>
      )}
    </div>
  );
}
