import { ContactSection } from "../components/ContactSection";
import { buildMeta } from "../lib/seo";

export function meta() {
  return buildMeta({
    title: "Contact",
    description: "Get in touch: email, social profiles and a contact form.",
    path: "/contact",
  });
}

export function Contact() {
  return (
    <section className="px-5 py-16 md:px-8 md:py-24">
      <div className="mx-auto max-w-4xl">
        <ContactSection heading={<h1 className="font-display text-4xl font-medium text-ink">Contact</h1>} />
      </div>
    </section>
  );
}

export default Contact;
