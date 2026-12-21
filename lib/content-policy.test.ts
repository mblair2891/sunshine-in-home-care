import assert from "node:assert/strict";
import test from "node:test";
import { applyContentUpdate, type SiteContent } from "./content-policy";

const base: SiteContent = {
  businessName: "Sunshine In Home Care LLC",
  email: "sunshine.inhomecare07@outlook.com",
  tagline: "To care for those who once cared for us is one of the highest honors.",
  heroTitle: "Home care in Grants Pass and Medford.",
  heroLede: "Family-owned care at home.",
  contactLede: "Call the office nearest you.",
  hoursSummary: "Monday–Friday, 9:00 a.m. to 5:00 p.m.",
  hours: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({
    day: day as SiteContent["hours"][number]["day"],
    closed: day === "Saturday" || day === "Sunday",
    open: day === "Saturday" || day === "Sunday" ? "" : "09:00",
    close: day === "Saturday" || day === "Sunday" ? "" : "17:00",
  })),
  emergencyContactName: "",
  emergencyContactPhone: "",
  offices: [
    {
      slug: "grants-pass",
      city: "Grants Pass",
      street: "777 NE 7th St Suite 103",
      region: "OR",
      zip: "97526",
      phone: "(541) 659-0862",
      tel: "+15416590862",
      fax: "(541) 295-8290",
      county: "Josephine County",
      communities: "Merlin, Rogue River",
      intro: "",
    },
    {
      slug: "medford",
      city: "Medford",
      street: "107 E Main St #23",
      region: "OR",
      zip: "97501",
      phone: "(541) 500-1197",
      tel: "+15415001197",
      fax: "(541) 500-1198",
      county: "Jackson County",
      communities: "Ashland, Central Point",
      intro: "",
    },
  ],
  services: [
    {
      slug: "personal-care",
      name: "Personal Care",
      nav: "Personal Care",
      description: "Help with bathing and dressing.",
      lead: "Care in the person's own home.",
    },
  ],
  testimonials: [{ quote: "They answer the phone.", attribution: "A family" }],
};

test("staff can update phones, addresses, hours, and emergency contact", () => {
  const submitted = structuredClone(base);
  submitted.businessName = "Someone else";
  submitted.email = "other@example.com";
  submitted.heroTitle = "Changed headline";
  submitted.offices[1].street = "200 Oak St";
  submitted.offices[1].phone = "541-555-0100";
  submitted.offices[1].fax = "(541) 555-0199";
  submitted.hoursSummary = "Monday–Thursday, 8:00 a.m. to 4:00 p.m.";
  submitted.emergencyContactName = "After hours";
  submitted.emergencyContactPhone = "541-555-0142";
  submitted.offices.push({
    slug: "ashland",
    city: "Ashland",
    street: "1 Main St",
    region: "OR",
    zip: "97520",
    phone: "(541) 555-0170",
    tel: "",
    fax: "(541) 555-0171",
    county: "",
    communities: "",
    intro: "",
  });
  const result = applyContentUpdate(base, submitted, "STAFF");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.content.businessName, base.businessName);
  assert.equal(result.content.email, base.email);
  assert.equal(result.content.heroTitle, base.heroTitle);
  assert.equal(result.content.offices[1].street, "200 Oak St");
  assert.equal(result.content.offices[1].phone, "(541) 555-0100");
  assert.equal(result.content.offices[1].tel, "+15415550100");
  assert.equal(result.content.offices[1].fax, base.offices[1].fax);
  assert.equal(result.content.hoursSummary, submitted.hoursSummary);
  assert.equal(result.content.emergencyContactPhone, "(541) 555-0142");
  assert.deepEqual(
    result.content.offices.map((office) => office.slug),
    ["grants-pass", "medford"],
  );
});

test("manager can update marketing fields and add a service area", () => {
  const submitted = structuredClone(base);
  submitted.heroTitle = "Care at home in the Rogue Valley.";
  submitted.services[0].lead = "A longer description of personal care.";
  submitted.testimonials.push({ quote: "Steady and kind.", attribution: "Jordan" });
  submitted.offices.push({
    slug: "ashland",
    city: "Ashland",
    street: "1 Main St",
    region: "OR",
    zip: "97520",
    phone: "(541) 555-0133",
    tel: "",
    fax: "(541) 555-0134",
    county: "Jackson County",
    communities: "Talent",
    intro: "Care for families in Ashland.",
  });
  const result = applyContentUpdate(base, submitted, "MANAGER");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.content.heroTitle, submitted.heroTitle);
  assert.equal(result.content.services[0].lead, submitted.services[0].lead);
  assert.equal(result.content.testimonials.length, 2);
  assert.deepEqual(
    result.content.offices.map((office) => office.slug),
    ["grants-pass", "medford", "ashland"],
  );
  assert.equal(result.content.offices[2].phone, "(541) 555-0133");
  assert.equal(result.content.offices[2].intro, "Care for families in Ashland.");
});

test("viewer cannot save", () => {
  const result = applyContentUpdate(base, base, "VIEWER");
  assert.equal(result.ok, false);
});

test("a bad phone number is rejected", () => {
  const submitted = structuredClone(base);
  submitted.offices[1].phone = "1197";
  const result = applyContentUpdate(base, submitted, "STAFF");
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.fieldErrors["offices.1.phone"], /10-digit/);
});
