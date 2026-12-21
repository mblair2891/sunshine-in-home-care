"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Role, SiteContent } from "@/lib/content-policy";

type Load = {
  content: SiteContent;
  updatedAt: string;
  updatedBy: string;
  role: Role;
};

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint ? <span className="hint">{hint}</span> : null}
      {error ? <span className="field-error">{error}</span> : null}
    </label>
  );
}

export function ContentEditor() {
  const [loaded, setLoaded] = useState<Load | null>(null);
  const [content, setContent] = useState<SiteContent | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  useEffect(() => {
    fetch("/api/content")
      .then(async (response) => {
        if (response.status === 401) {
          window.location.href = "/admin/login";
          return null;
        }
        if (!response.ok) throw new Error("The editor could not load the site text.");
        return response.json();
      })
      .then((body) => {
        if (!body) return;
        setLoaded(body);
        setContent(body.content);
      })
      .catch((reason: Error) => setError(reason.message));
  }, []);

  if (!content || !loaded) {
    return error ? <p className="error-banner" role="alert">{error}</p> : <p>Loading the current site text…</p>;
  }

  const role = loaded.role;
  const readOnly = role === "VIEWER";
  const marketing = role === "ADMIN" || role === "MANAGER";

  function updateOffice(index: number, patch: Partial<SiteContent["offices"][number]>) {
    setContent((current) => {
      if (!current) return current;
      const offices = current.offices.map((office, officeIndex) =>
        officeIndex === index ? { ...office, ...patch } : office,
      );
      return { ...current, offices };
    });
  }

  function addOffice() {
    setContent((current) => {
      if (!current) return current;
      const used = new Set(current.offices.map((office) => office.slug));
      let slug = "new-office";
      let count = 2;
      while (used.has(slug)) {
        slug = `new-office-${count}`;
        count += 1;
      }
      return {
        ...current,
        offices: [
          ...current.offices,
          {
            slug,
            city: "New city",
            street: "Street address",
            region: "OR",
            zip: "97501",
            phone: "",
            tel: "",
            fax: "",
            county: "",
            communities: "",
            intro: "",
          },
        ],
      };
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    setFieldErrors({});
    setPending(true);
    const response = await fetch("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(content),
    });
    const body = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(body.error || "The changes were not saved.");
      setFieldErrors(body.fieldErrors || {});
      return;
    }
    setContent(body.content);
    setLoaded(body);
    setMessage(body.warning || "Saved. The live site is updated.");
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <div>
        <h1>Edit site content</h1>
        <p className="lede">
          {readOnly
            ? "You can review this information. Saving is turned off for your account."
            : marketing
              ? "Phone numbers, addresses, hours, homepage text, services, and reviews."
              : "You can update phone numbers, addresses, hours, and the emergency contact."}
        </p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? (
        <div className="error-banner" role="alert">
          <p>{error}</p>
          {Object.keys(fieldErrors).length ? (
            <ul>
              {Object.entries(fieldErrors).map(([key, value]) => (
                <li key={key}>{value}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <fieldset disabled={readOnly || pending} className="stack">
        {content.offices.map((office, index) => (
          <section className="panel" key={office.slug}>
            <h2>{office.city} office</h2>
            <div className="grid-2">
              <Field label="Street address" error={fieldErrors[`offices.${index}.street`]}>
                <input
                  value={office.street}
                  onChange={(event) => updateOffice(index, { street: event.target.value })}
                  required
                />
              </Field>
              <Field label="City" error={fieldErrors[`offices.${index}.city`]}>
                <input
                  value={office.city}
                  onChange={(event) => updateOffice(index, { city: event.target.value })}
                  required
                />
              </Field>
              <Field label="State" error={fieldErrors[`offices.${index}.region`]}>
                <input
                  value={office.region}
                  maxLength={2}
                  onChange={(event) => updateOffice(index, { region: event.target.value })}
                  required
                />
              </Field>
              <Field label="ZIP code" error={fieldErrors[`offices.${index}.zip`]}>
                <input
                  value={office.zip}
                  onChange={(event) => updateOffice(index, { zip: event.target.value })}
                  required
                />
              </Field>
              <Field label="Phone" error={fieldErrors[`offices.${index}.phone`]}>
                <input
                  type="tel"
                  value={office.phone}
                  onChange={(event) => updateOffice(index, { phone: event.target.value })}
                  required
                />
              </Field>
              <Field label="Fax" error={fieldErrors[`offices.${index}.fax`]} hint={marketing ? undefined : "Only a manager can change the fax number."}>
                <input
                  type="tel"
                  value={office.fax}
                  disabled={!marketing}
                  onChange={(event) => updateOffice(index, { fax: event.target.value })}
                  required
                />
              </Field>
              {marketing ? (
                <>
                  <Field label="Web name" error={fieldErrors[`offices.${index}.slug`]} hint="Lowercase letters and dashes. This becomes the page address.">
                    <input value={office.slug} onChange={(event) => updateOffice(index, { slug: event.target.value })} required />
                  </Field>
                  <Field label="County" error={fieldErrors[`offices.${index}.county`]}>
                    <input value={office.county} onChange={(event) => updateOffice(index, { county: event.target.value })} />
                  </Field>
                  <Field label="Nearby towns" hint="Separate towns with commas." error={fieldErrors[`offices.${index}.communities`]}>
                    <input value={office.communities} onChange={(event) => updateOffice(index, { communities: event.target.value })} />
                  </Field>
                  <Field label="Short introduction" error={fieldErrors[`offices.${index}.intro`]} hint="Used on a new city's page. Grants Pass and Medford keep their existing stories.">
                    <textarea value={office.intro} onChange={(event) => updateOffice(index, { intro: event.target.value })} />
                  </Field>
                </>
              ) : null}
            </div>
            {marketing && content.offices.length > 1 ? (
              <button
                className="btn secondary"
                type="button"
                onClick={() =>
                  setContent({ ...content, offices: content.offices.filter((_, officeIndex) => officeIndex !== index) })
                }
              >
                Remove this office
              </button>
            ) : null}
          </section>
        ))}
        {marketing ? (
          <>
            <button className="btn secondary" type="button" onClick={addOffice}>
              Add a service area
            </button>
            <p className="hint">Fill in the real street, phone, and fax before you save. An empty phone cannot be published.</p>
          </>
        ) : null}

        <section className="panel">
          <h2>Hours of operation</h2>
          <Field label="Hours shown on the site" error={fieldErrors.hoursSummary} hint="Example: Monday–Friday, 9:00 a.m. to 5:00 p.m.">
            <input
              value={content.hoursSummary}
              onChange={(event) => setContent({ ...content, hoursSummary: event.target.value })}
              required
            />
          </Field>
          {content.hours.map((day, index) => (
            <div className="hours-row" key={day.day}>
              <strong>{day.day}</strong>
              <div className="hours-times">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={day.closed}
                    onChange={(event) => {
                      const hours = content.hours.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, closed: event.target.checked } : row,
                      );
                      setContent({ ...content, hours });
                    }}
                  />
                  Closed
                </label>
                {day.closed ? null : (
                  <>
                    <input
                      type="time"
                      value={day.open}
                      aria-label={`${day.day} opens`}
                      onChange={(event) => {
                        const hours = content.hours.map((row, rowIndex) =>
                          rowIndex === index ? { ...row, open: event.target.value } : row,
                        );
                        setContent({ ...content, hours });
                      }}
                    />
                    <input
                      type="time"
                      value={day.close}
                      aria-label={`${day.day} closes`}
                      onChange={(event) => {
                        const hours = content.hours.map((row, rowIndex) =>
                          rowIndex === index ? { ...row, close: event.target.value } : row,
                        );
                        setContent({ ...content, hours });
                      }}
                    />
                  </>
                )}
              </div>
            </div>
          ))}
          {fieldErrors.hours ? <p className="field-error">{fieldErrors.hours}</p> : null}
        </section>

        <section className="panel">
          <h2>Emergency contact</h2>
          <div className="grid-2">
            <Field label="Name" error={fieldErrors.emergencyContactName} hint="Leave both blank if you do not want this on the contact page.">
              <input
                value={content.emergencyContactName}
                onChange={(event) => setContent({ ...content, emergencyContactName: event.target.value })}
              />
            </Field>
            <Field label="Phone" error={fieldErrors.emergencyContactPhone}>
              <input
                type="tel"
                value={content.emergencyContactPhone}
                onChange={(event) => setContent({ ...content, emergencyContactPhone: event.target.value })}
              />
            </Field>
          </div>
        </section>

        {marketing ? (
          <>
            <section className="panel">
              <h2>Business and homepage</h2>
              <Field label="Business name" error={fieldErrors.businessName}>
                <input
                  value={content.businessName}
                  onChange={(event) => setContent({ ...content, businessName: event.target.value })}
                  required
                />
              </Field>
              <Field label="Email" error={fieldErrors.email}>
                <input
                  type="email"
                  value={content.email}
                  onChange={(event) => setContent({ ...content, email: event.target.value })}
                  required
                />
              </Field>
              <Field label="Tagline" error={fieldErrors.tagline}>
                <input
                  value={content.tagline}
                  onChange={(event) => setContent({ ...content, tagline: event.target.value })}
                  required
                />
              </Field>
              <Field label="Homepage headline" error={fieldErrors.heroTitle}>
                <input
                  value={content.heroTitle}
                  onChange={(event) => setContent({ ...content, heroTitle: event.target.value })}
                  required
                />
              </Field>
              <Field label="Homepage introduction" error={fieldErrors.heroLede}>
                <textarea
                  value={content.heroLede}
                  onChange={(event) => setContent({ ...content, heroLede: event.target.value })}
                  required
                />
              </Field>
              <Field label="Contact page introduction" error={fieldErrors.contactLede}>
                <textarea
                  value={content.contactLede}
                  onChange={(event) => setContent({ ...content, contactLede: event.target.value })}
                  required
                />
              </Field>
            </section>

            <section className="panel">
              <h2>Services</h2>
              {content.services.map((service, index) => (
                <div className="stack" key={service.slug}>
                  <h3>{service.name}</h3>
                  <Field label="Name on the site" error={fieldErrors[`services.${index}.name`]}>
                    <input
                      value={service.name}
                      onChange={(event) => {
                        const services = content.services.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, name: event.target.value } : item,
                        );
                        setContent({ ...content, services });
                      }}
                      required
                    />
                  </Field>
                  <Field label="Menu label" error={fieldErrors[`services.${index}.nav`]}>
                    <input
                      value={service.nav}
                      onChange={(event) => {
                        const services = content.services.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, nav: event.target.value } : item,
                        );
                        setContent({ ...content, services });
                      }}
                      required
                    />
                  </Field>
                  <Field label="Short description" error={fieldErrors[`services.${index}.description`]} hint="Used in search results.">
                    <textarea
                      value={service.description}
                      onChange={(event) => {
                        const services = content.services.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, description: event.target.value } : item,
                        );
                        setContent({ ...content, services });
                      }}
                      required
                    />
                  </Field>
                  <Field label="Opening paragraph" error={fieldErrors[`services.${index}.lead`]}>
                    <textarea
                      value={service.lead}
                      onChange={(event) => {
                        const services = content.services.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, lead: event.target.value } : item,
                        );
                        setContent({ ...content, services });
                      }}
                      required
                    />
                  </Field>
                </div>
              ))}
            </section>

            <section className="panel">
              <h2>Reviews</h2>
              {content.testimonials.map((item, index) => (
                <div className="stack" key={index}>
                  <Field label={`Quote ${index + 1}`} error={fieldErrors[`testimonials.${index}.quote`]}>
                    <textarea
                      value={item.quote}
                      onChange={(event) => {
                        const testimonials = content.testimonials.map((quote, quoteIndex) =>
                          quoteIndex === index ? { ...quote, quote: event.target.value } : quote,
                        );
                        setContent({ ...content, testimonials });
                      }}
                      required
                    />
                  </Field>
                  <Field label="Attribution" error={fieldErrors[`testimonials.${index}.attribution`]}>
                    <input
                      value={item.attribution}
                      onChange={(event) => {
                        const testimonials = content.testimonials.map((quote, quoteIndex) =>
                          quoteIndex === index ? { ...quote, attribution: event.target.value } : quote,
                        );
                        setContent({ ...content, testimonials });
                      }}
                      required
                    />
                  </Field>
                  {content.testimonials.length > 1 ? (
                    <button
                      className="btn secondary"
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          testimonials: content.testimonials.filter((_, quoteIndex) => quoteIndex !== index),
                        })
                      }
                    >
                      Remove this review
                    </button>
                  ) : null}
                </div>
              ))}
              {content.testimonials.length < 12 ? (
                <button
                  className="btn secondary"
                  type="button"
                  onClick={() =>
                    setContent({
                      ...content,
                      testimonials: [...content.testimonials, { quote: "", attribution: "" }],
                    })
                  }
                >
                  Add a review
                </button>
              ) : null}
            </section>
          </>
        ) : null}
      </fieldset>

      {readOnly ? null : (
        <div className="actions">
          <button className="btn" type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      )}
    </form>
  );
}
