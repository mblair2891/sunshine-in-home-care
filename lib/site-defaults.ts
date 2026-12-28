export const FEATURE_KEYS = [
  "consultationForm",
  "serviceAreas",
  "testimonials",
  "howItWorks",
  "pricing",
  "blog",
  "careers",
  "benefits",
  "caregiverStories",
  "referralProgram",
  "chatbot",
  "prominentCtas",
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];
export type FeatureFlags = Record<FeatureKey, boolean>;

export const defaultFeatures: FeatureFlags = {
  consultationForm: true,
  serviceAreas: true,
  testimonials: true,
  howItWorks: true,
  pricing: true,
  blog: true,
  careers: true,
  benefits: true,
  caregiverStories: true,
  referralProgram: true,
  chatbot: true,
  prominentCtas: true,
};

export const defaultPricing = {
  title: "What to expect on cost",
  body: "The consultation is free. Oregon private-duty rates often cluster near the statewide median of about $40 an hour, and Sunshine quotes its own rate only after seeing the home. You can decline and owe nothing.",
};

export const defaultBenefits = [
  {
    title: "Training before you work alone",
    body: "Caregivers are shown the routine, the paperwork, and the home-safety steps before a first solo shift.",
  },
  {
    title: "Nurse oversight",
    body: "A nurse leads training in medication support, delegation, and home safety.",
  },
  {
    title: "Local schedules",
    body: "Shifts are matched to the towns you can reliably reach in Grants Pass or Medford.",
  },
  {
    title: "Ask about current pay",
    body: "Pay, mileage, and benefits change. The office will tell you what is open when you apply, rather than posting a rate that may already be old.",
  },
];

export const defaultReferral = {
  title: "Know a dependable caregiver?",
  body: "Send their name and phone number. The office will contact them. Ask about the current referral thank-you when you submit, because that detail changes and is not listed here.",
};

export const defaultCareers = {
  headline: "",
  lede: "",
  why: "",
};

export const defaultChatbot = {
  enabled: true,
  greeting:
    "Hello. I can help with services, a free home visit, and caregiver questions. If I am not sure, I will help you reach a person.",
  handoffEmail: "sunshine.inhomecare07@outlook.com",
  handoffPhone: "(541) 500-1197",
};

export const defaultIntegrations = {
  webhookUrl: "",
  atsWebhookUrl: "",
  marketingWebhookUrl: "",
  calendlyUrl: "",
  analyticsId: "",
  llmBaseUrl: "https://api.x.ai/v1",
  llmModel: "grok-4.7",
  llmApiKeyEnc: "",
};

export const sampleArticle = {
  slug: "preparing-for-the-home-visit",
  title: "How to prepare for a free in-home consultation",
  excerpt: "What to have ready when a Sunshine coordinator visits a home in Grants Pass or Medford.",
  body: `A free consultation is a conversation in the home, not a test.

Have a list of medicines, even if you only want reminders. Write down the hours that feel hardest: mornings, a spouse's work shift, or the night. Mention stairs, pets, smoking, wandering, and anyone else already involved, such as a doctor, hospice, or home health.

The coordinator will talk through a plan and a price. You can decline and owe nothing. If you want care, the office matches a background-checked caregiver.

Call the Medford office at (541) 500-1197 or the Grants Pass office at (541) 659-0862 if you would rather talk with a person first.`,
  published: true,
};

export const sampleStory = {
  title: "A weekday morning",
  summary: "What a short morning visit often looks like.",
  body: `Many visits start before the household is fully awake. The caregiver knocks, greets the person by name, and follows the routine already in the house: a familiar chair, the radio, breakfast, then dressing or a shower at the person's pace.

Before leaving, they leave the kitchen usable and pass along the notes the family asked for. If something seems different, they call the office rather than guessing.

This describes the work. It is not a biography of one employee. Add a real caregiver story here only when that person has agreed to share it.`,
  published: true,
  sortOrder: 0,
};

export const seedKnowledge: { question: string; answer: string }[] = [
  {
    question: "What areas do you serve?",
    answer:
      "Sunshine has offices in Grants Pass and Medford. Care is provided in the home across Josephine and Jackson Counties, including towns such as Merlin, Rogue River, Cave Junction, Ashland, Central Point, Eagle Point, Phoenix, Talent, and Jacksonville. Call the nearest office if you are not sure the drive is in range.",
  },
  {
    question: "How do I schedule a free consultation?",
    answer:
      "Call the office or send the consultation form. A coordinator visits the house, meets the person, and leaves you with a written plan and a price. The visit is free, and you can decline.",
  },
  {
    question: "What services do you offer?",
    answer:
      "Sunshine provides non-medical help at home: personal care, Alzheimer's and dementia support, companionship, housekeeping and meals, respite, surgery recovery, and live-in or overnight care. A nurse oversees training. Care does not replace a physician, skilled home health, or hospice.",
  },
  {
    question: "Is the care medical?",
    answer:
      "No. Sunshine provides non-medical private duty support. Caregivers can give medication reminders and nurse-delegated medication support. They do not replace a doctor, skilled home health, or hospice.",
  },
  {
    question: "How much does care cost?",
    answer:
      "The in-home consultation is free. Oregon private-duty rates often cluster near the statewide median of about $40 an hour. Sunshine quotes its own rate only after seeing the home. You can decline and owe nothing.",
  },
  {
    question: "Are caregivers screened?",
    answer:
      "Yes. Caregivers are background-checked before they are introduced to a family, and they are trained before they work alone in a home. The agency is licensed, bonded, and insured.",
  },
  {
    question: "Are you hiring caregivers? How do I apply for a job?",
    answer:
      "Yes, Sunshine takes caregiver applications. Use the application on the Careers page, or call the office nearest you and say you want to work. Please do not use a client's home as a place to drop off an application. The office will tell you which shifts are open.",
  },
  {
    question: "Do you offer overnight or live-in care?",
    answer:
      "Yes. Some plans are a few hours. Others are evenings, weekends, overnights, or live-in care. The coordinator will say what the house actually needs after the free visit.",
  },
  {
    question: "What happens after I request care?",
    answer:
      "The office confirms the town, sets a free in-home assessment, and then gives you a written plan and a price. Care starts only if you want it to. If the caregiver match is wrong, the office rematches.",
  },
  {
    question: "Who do I call if I need a person right now?",
    answer:
      "Call the office. The Medford number is (541) 500-1197 and the Grants Pass number is (541) 659-0862. If you need emergency medical help, call 911. Sunshine is not an emergency medical service.",
  },
];
