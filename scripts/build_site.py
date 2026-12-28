#!/usr/bin/env python3
"""Generate the static Sunshine In Home Care site."""

import json
import re
import sys
from html import escape as esc
from pathlib import Path
from urllib.parse import quote_plus

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://www.sunshineinhomecarellc.com"
EMAIL = "sunshine.inhomecare07@outlook.com"

LOGO = """<svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true">
  <rect width="64" height="64" rx="16" fill="#1a463e"/>
  <circle cx="32" cy="32" r="9" fill="#f6e7c3"/>
  <g stroke="#f6e7c3" stroke-width="3" stroke-linecap="round">
    <path d="M32 8v6M32 50v6M8 32h6M50 32h6M14.5 14.5l4.2 4.2M45.3 45.3l4.2 4.2M14.5 49.5l4.2-4.2M45.3 18.7l4.2-4.2"/>
  </g>
</svg>"""

OFFICES = [
    {
        "slug": "grants-pass",
        "city": "Grants Pass",
        "county": "Josephine County",
        "street": "777 NE 7th St Suite 103",
        "region": "OR",
        "zip": "97526",
        "tel": "+15416590862",
        "phone": "(541) 659-0862",
        "fax": "(541) 295-8290",
        "lat": 42.4448084,
        "lon": -123.3220980,
        "communities": [
            "Grants Pass", "Merlin", "Rogue River", "Cave Junction",
            "Wilderville", "Murphy", "Selma", "Williams", "Wolf Creek",
            "and the Illinois Valley",
        ],
    },
    {
        "slug": "medford",
        "city": "Medford",
        "county": "Jackson County",
        "street": "107 E Main St #23",
        "region": "OR",
        "zip": "97501",
        "tel": "+15415001197",
        "phone": "(541) 500-1197",
        "fax": "(541) 500-1198",
        "lat": 42.3263235,
        "lon": -122.8729792,
        "communities": [
            "Medford", "Ashland", "Central Point", "Eagle Point",
            "White City", "Phoenix", "Talent", "Jacksonville",
            "Gold Hill", "and Shady Cove",
        ],
    },
]

# Edit this list, then run: python3 scripts/build_site.py
# A person with an empty name is left off the page.
# photo is a path such as "images/staff/ranna.jpg", or "" for the placeholder frame.
STAFF = [
    {
        "name": "Ranna Krawczyk",
        "role": "Owner and founder",
        "office": "Grants Pass and Medford",
        "bio": "Ranna started Sunshine In Home Care in 2017 so families in Southern Oregon could get steady help at home. She still owns the company. The standard she set is simple: pick up the phone, tell the truth about the plan, and stay through the hard weeks.",
        "photo": "",
        "initials": "RK",
    },
    {"name": "", "role": "", "office": "Grants Pass", "bio": "", "photo": "", "initials": ""},
    {"name": "", "role": "", "office": "Grants Pass", "bio": "", "photo": "", "initials": ""},
    {"name": "", "role": "", "office": "Medford", "bio": "", "photo": "", "initials": ""},
    {"name": "", "role": "", "office": "Medford", "bio": "", "photo": "", "initials": ""},
    {"name": "", "role": "", "office": "Both offices", "bio": "", "photo": "", "initials": ""},
]

SERVICES = [
    {
        "slug": "personal-care",
        "name": "Personal Care",
        "nav": "Personal Care",
        "image": "images/personal-care.jpg",
        "alt": "A caregiver walking arm in arm with an older man along a garden path beside a craftsman house",
        "title": "Personal Care at Home in Southern Oregon | Sunshine",
        "description": "Dignified help with bathing, dressing, grooming, and daily routines in Grants Pass and Medford. Schedule a free in-home consultation.",
        "h1": "Personal care at home, with dignity intact",
        "lead": "Bathing, dressing, grooming, and getting through the morning are private tasks. Sunshine caregivers help with them in the person's own bathroom and bedroom, at their pace, so they can stay in the home they already know.",
        "included": [
            "Bathing, showering, and sponge-bath support",
            "Dressing, grooming, and oral care",
            "Toileting and incontinence care",
            "Safe transfers, walking, and standby assistance",
            "Medication reminders and nurse-delegated medication support",
            "Help at mealtimes, including setup and companionship while eating",
            "A tidy bathroom and bedroom before the caregiver leaves",
        ],
        "who": "Families usually call when a parent is still sharp and proud, but the shower has become a worry, or when a spouse can no longer manage the physical work of the morning. Personal care also helps adults living with a disability or coming back from an illness who want practical help without moving into a facility.",
        "local": "In Grants Pass, that often means the house someone has kept for decades near the Rogue River or out toward Merlin and the Illinois Valley. In Medford and the rest of the Rogue Valley, adult children call between work and a parent's appointment and need a person who shows up when they said they would. Tell the coordinator which office is closest. Care still happens at the house, not at the office.",
        "more": "The caregiver follows the routine the person already has: the same robe, the same chair, the radio station they like. Help is offered, not taken over. If more support is needed later, the plan can grow into longer visits, dementia care, or overnight coverage without starting over with a new agency.",
    },
    {
        "slug": "alzheimers-dementia-care",
        "name": "Alzheimer's & Dementia Care",
        "nav": "Alzheimer's & Dementia Care",
        "image": "images/dementia-care.jpg",
        "alt": "A caregiver and an older man looking through a family photo album together on a sofa",
        "title": "Alzheimer's & Dementia Care at Home | Sunshine",
        "description": "Patient in-home dementia care in Josephine and Jackson Counties. Consistent caregivers, calm routines, and a nurse-supervised team.",
        "h1": "Alzheimer's and dementia care that protects the familiar",
        "lead": "A person living with Alzheimer's or another dementia usually does better in the rooms they already recognize. Sunshine provides patient, non-medical support at home, and keeps the family informed when the day was hard.",
        "included": [
            "A steady daily routine, with cues instead of quizzes",
            "Bathing, dressing, and meals at a pace that reduces fear",
            "Supervision so the person is not left alone when that is unsafe",
            "Walks, music, photo albums, and other familiar activities",
            "Help redirecting agitation without arguing",
            "Notes to the family about appetite, mood, sleep, and safety",
            "Respite hours so the primary family caregiver can rest",
        ],
        "who": "Some families call at the first missed medications and a new fear of the stove. Others call years in, when a spouse is up at night and cannot do it alone anymore. Both are the right time. Care can start a few hours a day and grow as the disease changes.",
        "local": "Grants Pass, Medford, Ashland, and Central Point families use this care to delay or avoid a move to memory care. Staying home only works if the match is calm and consistent, so Sunshine introduces caregivers for temperament, not just an open hour on a schedule. If a placement later becomes the right choice, the team will say so plainly rather than stretching a home plan past what is safe.",
        "more": "Caregivers are background-checked and trained, and a nurse oversees training in medication management, delegation, and home safety. Sunshine does not diagnose dementia and does not replace a neurologist, a hospice team, or a memory-care community. The work is the day itself: meals eaten, a person who is clean and comfortable, and a family that is not guessing what happened between breakfast and dinner.",
    },
    {
        "slug": "live-in-care",
        "name": "24/7 & Live-In Care",
        "nav": "24/7 & Live-In Care",
        "image": "images/porch.jpg",
        "alt": "A caregiver sharing coffee on a front porch with an older couple",
        "title": "24/7 & Live-In Home Care | Sunshine In Home Care",
        "description": "Overnight, live-in, and around-the-clock home care in Grants Pass and Medford. A free visit explains which schedule actually fits.",
        "h1": "24/7, overnight, and live-in care when a few hours is not enough",
        "lead": "Some homes need a person there at night, or all day, not a short morning visit. Sunshine arranges awake overnight care, 24-hour coverage, and live-in care across Josephine and Jackson Counties.",
        "included": [
            "Extended daytime shifts when one visit no longer covers the risks",
            "Awake overnight caregivers for falls, wandering, or frequent help",
            "24-hour care with rotating caregivers so someone is always on duty",
            "Live-in care when the home and the night-time needs can support it",
            "Weekend and holiday coverage",
            "Personal care, meals, and companionship inside the longer shift",
            "A coordinator the family can call when the plan needs to change",
        ],
        "who": "People call for 24-hour care after a fall, when a spouse can no longer stay awake, when dementia includes wandering, or when adult children live out of the area and need to know someone is in the house. Short-term 24-hour care is also used for the first days home from the hospital.",
        "local": "A Grants Pass ranch house and a Medford neighborhood downtown or in East Medford pose the same question: what does this person need at 2 a.m.? Live-in care and 24-hour awake care are not the same service. Live-in can suit someone who sleeps through the night and needs daytime help plus a person in the home. Awake overnight or rotating 24-hour care is the honest fit when help is needed through the night. The free consultation is where that difference is spelled out, with a price for each option.",
        "more": "Longer care still runs through the same steps: a free in-home assessment, a written plan, and a caregiver matched for personality and skill. If the first match is not right, Sunshine rematches. Around-the-clock care is a big decision. Families are encouraged to start the conversation before a crisis if they can, and to call the same day if they cannot.",
    },
    {
        "slug": "surgery-recovery",
        "name": "Surgery Recovery & Transitional Care",
        "nav": "Surgery Recovery",
        "image": "images/recovery.jpg",
        "alt": "A caregiver helping an older woman settle into an armchair at home with a cane nearby",
        "title": "Surgery Recovery Care at Home | Sunshine In Home Care",
        "description": "Non-medical help after surgery or a hospital stay in Grants Pass and Medford. Meals, rides, personal care, and a safer first week home.",
        "h1": "Surgery recovery and the first days back home",
        "lead": "The ride home from the hospital is often the easy part. The hard part is the first shower, the meal nobody feels like cooking, and the follow-up appointment on Thursday. Sunshine bridges that stretch with non-medical care at home.",
        "included": [
            "Help settling in and moving safely around the house",
            "Bathing, dressing, and grooming while strength comes back",
            "Meals, hydration, and a kitchen left in order",
            "Medication reminders, and medication support a nurse has delegated",
            "Rides to follow-up visits and the pharmacy",
            "Light housekeeping and laundry during recovery",
            "A clear note to the family if something in the day seems off",
        ],
        "who": "Hip and knee surgery, a cardiac procedure, a long illness, or any discharge where the person is not ready to be alone are common reasons to set this up before the hospital date. Discharge planners and adult children are both welcome to call. Care can last a few days or a few weeks, then step down to shorter visits or stop.",
        "local": "Families across Grants Pass and Josephine County, and families on the Medford and Rogue Valley hospital discharge lists, use transitional care so a parent is not alone the first night. Sunshine is not the hospital's home-health nurse. Skilled nursing, wound care, injections, and physical therapy stay with the clinical team. Sunshine handles the rest of the day so those clinical visits are not the only support in the house.",
        "more": "If you already have a discharge date, say so on the first call. The coordinator will tell you honestly whether a safe match can be ready in time. Bring the discharge papers, the medication list, and any restrictions on bathing, stairs, or driving to the in-home visit.",
    },
    {
        "slug": "companionship",
        "name": "Companionship",
        "nav": "Companionship",
        "image": "images/companionship.jpg",
        "alt": "An older woman and a caregiver laughing over a card game at a kitchen table",
        "title": "Companionship Care at Home | Sunshine In Home Care",
        "description": "Conversation, outings, and a steady presence for older adults in Grants Pass and Medford. A free in-home consultation starts the match.",
        "h1": "Companionship for days that have gotten too quiet",
        "lead": "Loneliness is not a small problem. A regular caregiver who talks, plays cards, takes a walk, and notices when something is wrong can change the shape of a week for an older adult living alone.",
        "included": [
            "Conversation, games, puzzles, and shared meals",
            "Walks, porch time, and hobbies the person still enjoys",
            "Accompaniment to worship, club meetings, or a grandchild's game",
            "Rides to social visits when driving is no longer comfortable",
            "A watchful eye for changes in mood, appetite, or the house",
            "Letter writing, photo albums, and keeping family stories going",
            "Companionship paired with personal care when both are needed",
        ],
        "who": "This is often the right start for someone who does not want \"a caregiver\" but would like a person to have lunch with. It is also the right addition when personal care is already in place and the afternoons are still empty. Widows and widowers, people whose friends have moved, and adults whose children live out of state use companionship care the most.",
        "local": "A Grants Pass afternoon, or a Medford neighborhood where the neighbors have changed: the visit is built around that person's actual life, not a generic activity list. Caregivers are matched for personality. A quiet reader and a person who wants to talk politics should not be forced into the same kitchen.",
        "more": "Companionship is non-medical, and it is still skilled work. The caregiver is reliable, background-checked, and expected to communicate. Families hear how the visit went. If the person would do better with more help than conversation, the coordinator will say that early.",
    },
    {
        "slug": "housekeeping-meal-prep",
        "name": "Housekeeping, Meals & Errands",
        "nav": "Housekeeping, Meals & Errands",
        "image": "images/meal-prep.jpg",
        "alt": "An older woman and a caregiver preparing vegetables together in a bright kitchen",
        "title": "Housekeeping, Meals & Errands at Home | Sunshine",
        "description": "Light housekeeping, home-cooked meals, laundry, errands, and rides in Grants Pass and Medford. Free in-home consultation.",
        "h1": "Meals, a tidy home, errands, and a ride when you need one",
        "lead": "The house falls behind before a person is ready to leave it. Sunshine caregivers cook, do laundry, keep the main rooms livable, run errands, and drive to appointments, alongside personal care or on their own.",
        "included": [
            "Meal planning and cooking to the tastes and diet notes you provide",
            "Grocery shopping and putting food away",
            "Laundry, linens, and dishes",
            "Light housekeeping: kitchen, bathroom, floors, and surfaces",
            "Pharmacy pickup and other local errands",
            "Transportation to appointments, worship, and the store",
            "Taking out trash and recycling and watering indoor plants",
        ],
        "who": "This helps someone whose energy is gone by noon, a couple where neither person should be driving, and a family that can visit on Sunday but cannot cover Tuesday's laundry and Thursday's lab draw. It is also part of almost every personal-care and recovery plan.",
        "local": "Errands follow the town. A Grants Pass caregiver learns the pharmacy, the clinic, and the store that person already uses. Medford visits often include a ride across the valley to a specialist. Ask at the consultation if a specific destination is in range.",
        "more": "This is light housekeeping, not a move-out deep clean, not yard work, and not home repair. If the house needs a one-time heavy clean before regular care will work, the coordinator will say so and help you think about what has to happen first. Transportation is for the client's appointments and errands, arranged as part of the care plan, not a taxi service for the whole family.",
    },
    {
        "slug": "respite-care",
        "name": "Respite Care",
        "nav": "Respite Care",
        "image": "images/consultation.jpg",
        "alt": "A family and a care coordinator talking together at a kitchen table",
        "title": "Respite Care for Family Caregivers | Sunshine In Home Care",
        "description": "Short-term in-home respite in Grants Pass and Medford so a family caregiver can rest, travel, or keep an appointment. Free consultation.",
        "h1": "Respite care so the family caregiver can step away",
        "lead": "The person who has been doing everything also needs a doctor's appointment, a night of sleep, or a week out of town. Respite care puts a Sunshine caregiver in the home so that break is real, and the person receiving care is not left with a stranger who was never introduced.",
        "included": [
            "A few hours so a spouse can leave the house",
            "Coverage for the family caregiver's own medical visits",
            "Weekend care and short-term blocks",
            "Several days or a week while family travels",
            "The same personal care, meals, and companionship as an ongoing plan",
            "A written handoff so the family returns to a clear report",
            "The option to convert respite into a regular schedule",
        ],
        "who": "Spouses of people living with dementia use respite the most, followed by adult children who flew in and have to fly home, and families testing in-home care before committing to a weekly plan. You do not have to be in crisis to deserve a break. A planned break is safer than waiting until someone collapses.",
        "local": "Respite is available from the Grants Pass and Medford offices, in the home the person already lives in. If you need coverage that starts on a specific Friday because of a flight, say that on the first call. Matching takes more care than filling a hole, and the coordinator would rather tell you the real timeline than promise a same-day stranger.",
        "more": "Respite caregivers follow the routine you write down: medications, foods to avoid, what soothes a hard moment, who to call. Bring that list to the free consultation, or make it together there. When you return, you should not have to reconstruct the days from a blank notebook.",
    },
]

FAQS = [
    (
        "How much does in-home care cost in Grants Pass or Medford?",
        "Across Oregon, private-duty home care often falls near a statewide median of about $40 an hour, according to the 2025 CareScout Cost of Care Survey. That is a market figure, not a Sunshine rate. Your price depends on hours, the kind of help, and whether care is daytime, overnight, or around the clock. A few mornings a week and 24-hour care are different plans and different budgets. The in-home consultation is free. You leave with a written plan and a clear price before anyone starts, and you are not obligated to move forward.",
    ),
    (
        "Is there a minimum number of hours?",
        "Many families start with visits of about three hours. Sunshine also arranges longer days, weekends, overnights, live-in care, and 24-hour coverage. Short-term help, including the days after a hospital stay, is welcome. The minimum that fits your home is confirmed at the free consultation, not guessed from a chart.",
    ),
    (
        "Which towns do you serve?",
        "Sunshine serves Josephine County and Jackson County. That includes Grants Pass, Merlin, Rogue River, Cave Junction and the Illinois Valley, Medford, Ashland, Central Point, Eagle Point, White City, Phoenix, Talent, Jacksonville, Gold Hill, and Shady Cove. If your town is nearby and not on this list, call. A coordinator will tell you whether that address is in range before you set a visit.",
    ),
    (
        "How do families pay for care?",
        "Most families pay privately. Long-term care insurance sometimes reimburses non-medical home care, depending on the policy. Bring the policy to the consultation and the team will help you see what the next step usually looks like. Medicare does not typically pay for non-medical private duty home care. Sunshine is not a skilled home-health agency and does not bill Medicare for these services.",
    ),
    (
        "How does caregiver matching work?",
        "You call or send the form. A coordinator comes to the home at no charge, listens to the routine, and writes a care plan. Matching looks at personality, skills, schedule, language, and location, not just who is free that afternoon. Whenever timing allows, you meet the caregiver before the first shift. If the fit is wrong, say so. Sunshine would rather rematch than ask a family to live with a poor fit. Caregivers are background-checked before they are introduced.",
    ),
    (
        "Is Sunshine a medical home health agency?",
        "No. Sunshine provides non-medical private duty home care: personal care, companionship, meals, light housekeeping, errands, transportation, and medication reminders or support a nurse has trained and delegated. Caregivers do not replace a doctor, a skilled nurse, a therapist, or a hospice team. When those professionals are already involved, Sunshine can handle the daily support around their visits. A nurse oversees caregiver training in medication management, delegation, and home safety.",
    ),
    (
        "How soon can care start?",
        "It depends on the schedule and the match. Say on the first call if a hospital discharge, a trip, or an urgent gap is the reason. The team moves as fast as a safe match allows, and same-week starts are common when the request is clear. If you need someone today, call the office nearest you instead of waiting on the form.",
    ),
    (
        "Do you cover weekends, overnights, and 24-hour care?",
        "Yes. Care can be a few hours a day, weekends only, awake overnights, live-in, or full 24/7 coverage. Live-in care and 24-hour awake care are not the same thing. The consultation is where that difference is explained in plain language and matched to what the person needs at night.",
    ),
    (
        "Who can receive care?",
        "Older adults are the heart of the work. Sunshine also helps adults recovering from surgery, living with a disability, or needing support through an illness. The person does not have to be a senior. Care happens in the home, so the plan follows their kitchen, their chair, and their habits.",
    ),
    (
        "What happens at the free in-home consultation?",
        "A coordinator visits the home, meets the person who needs care, and talks with the family about the day, safety, personality, schedule, and budget. You leave with a recommended plan and a price. There is no fee and no pressure to sign that day. Offices are typically open weekdays from 9:00 a.m. to 5:00 p.m. Care itself is available evenings, weekends, and overnight.",
    ),
    (
        "How are medications handled?",
        "Caregivers can remind a person to take medication and can help with medication tasks when a nurse has trained them and delegated that support. A nurse oversees training in medication management, delegation, and home safety. Sunshine does not prescribe, change doses, or replace a pharmacist or physician. Bring the current medication list to the consultation.",
    ),
    (
        "Are caregivers screened?",
        "Yes. Caregivers are background-checked before they are introduced to a family, and they are trained before they work alone in a home. Sunshine In Home Care LLC is licensed, bonded, and insured. Ask the office if you need documentation for a long-term care insurance file or a discharge planner.",
    ),
]

# Editable business facts. content/site.json overrides these when present.
# The Next.js admin writes that file and the database copy of the same shape.
CONTENT = {
    "businessName": "Sunshine In Home Care LLC",
    "email": EMAIL,
    "tagline": "To care for those who once cared for us is one of the highest honors.",
    "heroTitle": "Home care in Grants Pass and Medford.",
    "heroLede": "Sunshine In Home Care is the family-owned team Ranna Krawczyk started in 2017. Caregivers help with personal care, dementia, meals, and around-the-clock support so someone can stay in their own home.",
    "contactLede": "A coordinator from Grants Pass or Medford will talk with you about the person, the house, and the hours. If the need is today, use the phone.",
    "hoursSummary": "Monday–Friday, 9:00 a.m. to 5:00 p.m.",
    "hours": [],
    "emergencyContactName": "",
    "emergencyContactPhone": "",
    "testimonials": [],
}

FEATURES = {
    "consultationForm": True,
    "serviceAreas": True,
    "testimonials": True,
    "howItWorks": True,
    "pricing": True,
    "blog": True,
    "careers": True,
    "benefits": True,
    "caregiverStories": True,
    "referralProgram": True,
    "chatbot": True,
    "prominentCtas": True,
}
PRICING = {
    "title": "What to expect on cost",
    "body": "The consultation is free. Oregon private-duty rates often cluster near the statewide median of about $40 an hour, and Sunshine quotes its own rate only after seeing the home. You can decline and owe nothing.",
}
BENEFITS = [
    {"title": "Training before you work alone", "body": "Caregivers are shown the routine, the paperwork, and the home-safety steps before a first solo shift."},
    {"title": "Nurse oversight", "body": "A nurse leads training in medication support, delegation, and home safety."},
    {"title": "Local schedules", "body": "Shifts are matched to the towns you can reliably reach in Grants Pass or Medford."},
    {"title": "Ask about current pay", "body": "Pay, mileage, and benefits change. The office will tell you what is open when you apply."},
]
REFERRAL = {
    "title": "Know a dependable caregiver?",
    "body": "Send their name and phone number. The office will contact them. Ask about the current referral thank-you when you submit, because that detail changes and is not listed here.",
}
CAREERS_PAGE = {"headline": "", "lede": "", "why": ""}
CHAT_PUBLIC = {
    "enabled": True,
    "greeting": "Hello. I can help with services, a free home visit, and caregiver questions. If I am not sure, I will help you reach a person.",
    "handoffPhone": "(541) 500-1197",
    "handoffEmail": EMAIL,
}
CALENDLY_URL = ""
ANALYTICS_ID = ""
BLOG_POSTS = [
    {
        "slug": "preparing-for-the-home-visit",
        "title": "How to prepare for a free in-home consultation",
        "excerpt": "What to have ready when a Sunshine coordinator visits a home in Grants Pass or Medford.",
        "body": "A free consultation is a conversation in the home, not a test.\n\nHave a list of medicines, even if you only want reminders. Write down the hours that feel hardest. Mention stairs, pets, smoking, wandering, and anyone else already involved, such as a doctor, hospice, or home health.\n\nThe coordinator will talk through a plan and a price. You can decline and owe nothing.\n\nCall the Medford office at (541) 500-1197 or the Grants Pass office at (541) 659-0862 if you would rather talk with a person first.",
        "published": True,
    }
]
STORIES = [
    {
        "title": "A weekday morning",
        "summary": "What a short morning visit often looks like.",
        "body": "Many visits start before the household is fully awake. The caregiver follows the routine already in the house: a familiar chair, the radio, breakfast, then dressing or a shower at the person's pace.\n\nBefore leaving, they leave the kitchen usable and pass along the notes the family asked for. If something seems different, they call the office rather than guessing.\n\nThis describes the work. It is not a biography of one employee.",
    }
]


def feature(name):
    return bool(FEATURES.get(name, True))


def rich_text(text):
    chunks = [part.strip() for part in str(text or "").split("\n\n") if part.strip()]
    return "".join("<p>%s</p>" % esc(part) for part in chunks)


def city_list():
    names = [office["city"] for office in OFFICES]
    if len(names) <= 1:
        return names[0] if names else "Southern Oregon"
    if len(names) == 2:
        return "%s and %s" % (names[0], names[1])
    return ", ".join(names[:-1]) + ", and " + names[-1]


def parse_communities(value):
    if isinstance(value, list):
        return [str(part).strip() for part in value if str(part).strip()]
    if isinstance(value, str):
        return [part.strip() for part in value.split(",") if part.strip()]
    return []


def make_office(item):
    phone = str(item.get("phone") or "").strip()
    communities = parse_communities(item.get("communities")) or [str(item.get("city") or "the surrounding area")]
    return {
        "slug": item["slug"],
        "city": str(item.get("city") or item["slug"]).strip(),
        "county": str(item.get("county") or "").strip(),
        "street": str(item.get("street") or "").strip(),
        "region": str(item.get("region") or "OR").strip(),
        "zip": str(item.get("zip") or "").strip(),
        "tel": item.get("tel") or tel_from_phone(phone),
        "phone": phone,
        "fax": str(item.get("fax") or "").strip(),
        "lat": None,
        "lon": None,
        "communities": communities,
        "intro": str(item.get("intro") or "").strip(),
    }


def sync_offices(incoming_list):
    if not isinstance(incoming_list, list) or not incoming_list:
        return
    by_slug = {office["slug"]: office for office in OFFICES}
    ordered = []
    seen = set()
    for item in incoming_list:
        if not isinstance(item, dict):
            continue
        slug = str(item.get("slug") or "").strip()
        if not slug or slug in seen:
            continue
        seen.add(slug)
        if slug in by_slug:
            office = by_slug[slug]
            for key in ("street", "city", "region", "zip", "phone", "fax"):
                if item.get(key):
                    office[key] = str(item[key]).strip()
            office["tel"] = item.get("tel") or tel_from_phone(office["phone"])
            if item.get("county"):
                office["county"] = str(item["county"]).strip()
            communities = parse_communities(item.get("communities"))
            if communities:
                office["communities"] = communities
            if item.get("intro"):
                office["intro"] = str(item["intro"]).strip()
            ordered.append(office)
        else:
            ordered.append(make_office(item))
    if ordered:
        OFFICES[:] = ordered


def apply_extras(data):
    global CALENDLY_URL, ANALYTICS_ID
    features = data.get("features")
    if isinstance(features, dict):
        for key in list(FEATURES):
            if key in features:
                FEATURES[key] = bool(features[key])
    pricing = data.get("pricing")
    if isinstance(pricing, dict):
        if pricing.get("title"):
            PRICING["title"] = str(pricing["title"])
        if pricing.get("body"):
            PRICING["body"] = str(pricing["body"])
    if isinstance(data.get("benefits"), list) and data["benefits"]:
        BENEFITS[:] = [item for item in data["benefits"] if isinstance(item, dict)]
    referral = data.get("referral")
    if isinstance(referral, dict):
        if referral.get("title"):
            REFERRAL["title"] = str(referral["title"])
        if referral.get("body"):
            REFERRAL["body"] = str(referral["body"])
    careers = data.get("careersPage")
    if isinstance(careers, dict):
        for key in ("headline", "lede", "why"):
            if key in careers:
                CAREERS_PAGE[key] = str(careers.get(key) or "")
    chatbot = data.get("chatbot")
    if isinstance(chatbot, dict):
        for key in ("enabled", "greeting", "handoffPhone", "handoffEmail"):
            if key in chatbot and chatbot[key] is not None:
                CHAT_PUBLIC[key] = chatbot[key]
        FEATURES["chatbot"] = bool(CHAT_PUBLIC.get("enabled"))
    if "calendlyUrl" in data:
        CALENDLY_URL = str(data.get("calendlyUrl") or "")
    if "analyticsId" in data:
        ANALYTICS_ID = str(data.get("analyticsId") or "")
    if isinstance(data.get("blogPosts"), list):
        BLOG_POSTS[:] = [
            post for post in data["blogPosts"]
            if isinstance(post, dict) and post.get("published", True) and post.get("slug")
        ]
    if isinstance(data.get("stories"), list):
        STORIES[:] = [story for story in data["stories"] if isinstance(story, dict) and story.get("title")]


def hours_summary():
    text = (CONTENT.get("hoursSummary") or "").strip()
    return text or "Monday–Friday, 9:00 a.m. to 5:00 p.m."


def hours_clause():
    """Hours phrase without a trailing period, for sentences that add one."""
    return hours_summary().rstrip().removesuffix(".")


def embed(text):
    """Escape text that is spliced into a percent-formatted template."""
    return str(text).replace("%", "%%")


def tel_from_phone(phone):
    digits = re.sub(r"\D", "", phone or "")
    if len(digits) == 10:
        return "+1" + digits
    if len(digits) == 11 and digits.startswith("1"):
        return "+" + digits
    return ""


def opening_hours_ld():
    specs = []
    for row in CONTENT.get("hours") or []:
        if row.get("closed"):
            continue
        if not row.get("open") or not row.get("close"):
            continue
        specs.append(
            {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": row["day"],
                "opens": row["open"],
                "closes": row["close"],
            }
        )
    if not specs:
        specs.append(
            {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                "opens": "09:00",
                "closes": "17:00",
            }
        )
    return specs


def emergency_paragraph():
    name = (CONTENT.get("emergencyContactName") or "").strip()
    phone = (CONTENT.get("emergencyContactPhone") or "").strip()
    if not phone:
        return ""
    label = esc(name) if name else "Emergency line"
    tel = tel_from_phone(phone)
    return '<p>Emergency contact: %s <a href="tel:%s">%s</a></p>' % (
        label,
        esc(tel or phone),
        esc(phone),
    )


def quote_cards(items):
    cards = []
    for item in items:
        cards.append(
            """
        <figure class="quote-card">
          <p>%s</p>
          <footer>%s</footer>
        </figure>"""
            % (esc(item.get("quote") or ""), esc(item.get("attribution") or ""))
        )
    return "".join(cards)


def faq_pairs():
    pairs = []
    for question, answer in FAQS:
        answer = answer.replace(
            "Offices are typically open weekdays from 9:00 a.m. to 5:00 p.m.",
            "Offices are typically open " + hours_clause() + ".",
        )
        pairs.append((question, answer))
    return pairs


def apply_content(data):
    """Overlay editable fields onto the page generator. Unknown keys are ignored."""
    global EMAIL
    if not isinstance(data, dict):
        raise ValueError("content must be an object")
    for key in (
        "businessName",
        "email",
        "tagline",
        "heroTitle",
        "heroLede",
        "contactLede",
        "hoursSummary",
        "emergencyContactName",
        "emergencyContactPhone",
    ):
        if key in data and data[key] is not None:
            CONTENT[key] = data[key]
    if data.get("email"):
        EMAIL = data["email"].strip()
        CONTENT["email"] = EMAIL
    if isinstance(data.get("hours"), list):
        CONTENT["hours"] = data["hours"]
    if isinstance(data.get("testimonials"), list):
        CONTENT["testimonials"] = data["testimonials"]
    sync_offices(data.get("offices"))
    incoming_services = {s.get("slug"): s for s in data.get("services") or [] if s.get("slug")}
    for service in SERVICES:
        incoming = incoming_services.get(service["slug"])
        if not incoming:
            continue
        for key in ("name", "nav", "description", "lead"):
            if incoming.get(key):
                service[key] = str(incoming[key]).strip()
    apply_extras(data)


def load_content_file():
    path = ROOT / "content" / "site.json"
    if path.exists():
        apply_content(json.loads(path.read_text(encoding="utf-8")))
    runtime = ROOT / "content" / "runtime.json"
    if runtime.exists():
        apply_content(json.loads(runtime.read_text(encoding="utf-8")))


def root(depth):
    return "./" if depth == 0 else "../" * depth


def href(depth, url):
    if url == "/":
        return root(depth)
    return root(depth) + url.strip("/") + "/"


def asset(depth, path):
    return root(depth) + path


def depth_of(url):
    if url == "/":
        return 0
    return url.strip("/").count("/") + 1


def out_path(url):
    if url == "/":
        return ROOT / "index.html"
    return ROOT / url.strip("/") / "index.html"


def ld(obj):
    raw = json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c")
    return '<script type="application/ld+json">%s</script>' % raw


def phone_lines():
    return "".join(
        '<a href="tel:%s">%s %s</a>' % (o["tel"], esc(o["city"]), o["phone"])
        for o in OFFICES
    )


def phone_sheet():
    return "".join(
        '<a class="phone-link" href="tel:%s"><span>%s</span><span>%s</span></a>'
        % (o["tel"], esc(o["city"]), o["phone"])
        for o in OFFICES
    )


def phone_stack():
    blocks = []
    for o in OFFICES:
        blocks.append(
            "<p><strong>%s</strong><br>%s<br>%s %s<br>"
            '<a href="tel:%s">%s</a></p>'
            % (
                esc(o["city"]),
                esc(o["street"]),
                esc(o["city"]),
                o["zip"],
                o["tel"],
                o["phone"],
            )
        )
    return "\n".join(blocks)


def map_link(o):
    query = "%s, %s, OR %s" % (o["street"], o["city"], o["zip"])
    url = "https://www.google.com/maps/search/?api=1&query=" + quote_plus(query)
    return '<a class="map-link" href="%s" rel="noopener noreferrer">Get directions</a>' % esc(url)


def crumbs_html(depth, items):
    parts = ['<nav class="crumbs" aria-label="Breadcrumb">']
    for i, (label, url) in enumerate(items):
        if url:
            parts.append('<a href="%s">%s</a>' % (href(depth, url), esc(label)))
        else:
            parts.append("<span>%s</span>" % esc(label))
        if i < len(items) - 1:
            parts.append('<span aria-hidden="true">/</span>')
    parts.append("</nav>")
    return "".join(parts)


def crumbs_ld(items, page_url):
    elements = []
    for i, (label, url) in enumerate(items, 1):
        elements.append(
            {
                "@type": "ListItem",
                "position": i,
                "name": label,
                "item": BASE + (url or page_url),
            }
        )
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": elements}


def org_ref():
    return {"@id": BASE + "/#organization"}


def local_business(o):
    data = {
        "@type": "LocalBusiness",
        "@id": BASE + "/#office-" + o["slug"],
        "name": "Sunshine In Home Care LLC — " + o["city"],
        "image": BASE + "/images/hero.jpg",
        "url": BASE + "/locations/" + o["slug"] + "/",
        "telephone": o["tel"],
        "faxNumber": o["fax"],
        "email": EMAIL,
        "priceRange": "$$",
        "parentOrganization": org_ref(),
        "address": {
            "@type": "PostalAddress",
            "streetAddress": o["street"],
            "addressLocality": o["city"],
            "addressRegion": "OR",
            "postalCode": o["zip"],
            "addressCountry": "US",
        },
        "areaServed": {"@type": "AdministrativeArea", "name": (o.get("county") or o["city"]) + ", Oregon"},
        "openingHoursSpecification": opening_hours_ld(),
    }
    lat = o.get("lat")
    lon = o.get("lon")
    if isinstance(lat, (int, float)) and isinstance(lon, (int, float)):
        data["geo"] = {
            "@type": "GeoCoordinates",
            "latitude": o["lat"],
            "longitude": o["lon"],
        }
    return data


def organization_ld():
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "@id": BASE + "/#organization",
                "name": CONTENT["businessName"],
                "url": BASE + "/",
                "logo": BASE + "/favicon.svg",
                "email": EMAIL,
                "foundingDate": "2017",
                "slogan": CONTENT["tagline"],
                "founder": {"@type": "Person", "name": "Ranna Krawczyk"},
                "areaServed": [(o.get("county") or o["city"]) + ", OR" for o in OFFICES],
                "knowsAbout": [s["name"] for s in SERVICES],
            },
            *[local_business(o) for o in OFFICES],
        ],
    }


def cta(depth):
    if not feature("prominentCtas"):
        return ""
    return """
    <section class="section" aria-label="Schedule care">
      <div class="wrap">
        <div class="cta-band">
          <div>
            <h2>Schedule a free in-home consultation.</h2>
            <p>A coordinator comes to the house, listens first, and leaves you with a plan and a price. There is no fee and no obligation.</p>
            <p>%s</p>
          </div>
          <div class="btn-row">
            <a class="btn btn-light" href="%s">Schedule a Free In-Home Consultation</a>
            <button class="btn btn-ghost-light js-call" type="button">Call Now</button>
          </div>
        </div>
      </div>
    </section>
    """ % (phone_lines().replace("</a><a", "</a><br><a"), href(depth, "/contact/"))


def select_options(names, chosen=""):
    return "".join(
        "<option%s>%s</option>" % (" selected" if name == chosen else "", esc(name)) for name in names
    )


def form_fields(office="", care=""):
    # Only a name, a phone, and consent are required. The coordinator asks the rest on the call.
    return """
    <p class="hp" aria-hidden="true"><label>Company<input name="company" tabindex="-1" autocomplete="off"></label></p>
    <div class="form-row">
      <label>Your name
        <input name="name" required autocomplete="name">
      </label>
      <label>Phone
        <input name="phone" type="tel" required autocomplete="tel" inputmode="tel" placeholder="(541) 555-0100">
      </label>
    </div>
    <div class="form-row">
      <label>Nearest office
        <select name="office">
          <option>Not sure yet</option>
          %s
        </select>
      </label>
      <label>Help you are looking for
        <select name="care">
          <option>Not sure yet</option>
          %s
        </select>
      </label>
    </div>
    <label>Email (optional)
      <input name="email" type="email" autocomplete="email">
    </label>
    <label>Anything we should know? (optional)
      <textarea name="message" rows="3" placeholder="Who needs care, and when you hope to start"></textarea>
    </label>
    <label class="check">
      <input type="checkbox" name="consent" value="yes" required>
      <span>You may call or email me about this request. Sunshine will not sell this information.</span>
    </label>
    """ % (
        select_options(["%s office" % o["city"] for o in OFFICES], office),
        select_options([s["name"] for s in SERVICES], care),
    )


def consult_form(office="", care=""):
    if not feature("consultationForm"):
        return """
        <div class="form">
          <h2>Call the office</h2>
          <p class="form-note">The online request form is turned off. Call and a coordinator will help.</p>
          %s
        </div>
        """ % phone_stack()
    return """
    <form class="form" id="request" data-sunshine-form="consultation" novalidate>
      <h2>Request a free in-home consultation</h2>
      <p class="form-note">Leave your name and number, and a coordinator will call you back. If you need someone soon, calling is fastest.</p>
      %s
      <button class="btn btn-primary" type="submit">Request my free visit</button>
    </form>
    """ % form_fields(office, care)


def request_section(office="", care=""):
    return """
    <section class="section band">
      <div class="wrap split">
        <div class="prose">
          <h2>Tell us who needs help.</h2>
          <p>A coordinator calls you back, confirms the town, and sets a free visit at the house. You get a written plan and a price. There is no fee and no obligation.</p>
          <p>Would you rather talk now? Call the nearest office.</p>
          %s
        </div>
        <div class="panel">%s</div>
      </div>
    </section>
    """ % (phone_stack(), consult_form(office, care))


def main_action(depth, section):
    """The one button a visitor sees on every screen: apply on job pages, a visit elsewhere."""
    if section == "careers" and feature("careers"):
        return href(depth, "/careers/apply/") + "#apply", "Apply Now", "Apply"
    return href(depth, "/contact/") + "#request", "Free Consultation", "Consult"


def header(depth, section):
    action_url, action_label, action_short = main_action(depth, section)
    service_links = ['<a href="%s">All services</a>' % href(depth, "/services/")]
    for s in SERVICES:
        service_links.append(
            '<a href="%s"%s>%s</a>'
            % (
                href(depth, "/services/" + s["slug"] + "/"),
                ' aria-current="page"' if section == s["slug"] else "",
                esc(s["nav"]),
            )
        )
    office_links = ['<a href="%s">All locations</a>' % href(depth, "/locations/")]
    for o in OFFICES:
        office_links.append(
            '<a href="%s"%s>Home care in %s</a>'
            % (
                href(depth, "/locations/" + o["slug"] + "/"),
                ' aria-current="page"' if section == o["slug"] else "",
                esc(o["city"]),
            )
        )

    def current(key):
        return ' aria-current="page"' if section == key else ""

    process_html = ""
    if feature("howItWorks"):
        process_html = '<a href="%s"%s>Our Process</a>' % (href(depth, "/how-we-work/"), current("process"))
    locations_html = ""
    if feature("serviceAreas"):
        locations_html = (
            '<div class="nav-drop"><button type="button" aria-expanded="false">Locations</button><div class="dropdown">%s</div></div>'
            % "".join(office_links)
        )
    reviews_html = ""
    if feature("testimonials"):
        reviews_html = '<a href="%s"%s>Reviews</a>' % (href(depth, "/testimonials/"), current("reviews"))
    extra_nav = []
    if feature("blog"):
        extra_nav.append('<a href="%s"%s>Articles</a>' % (href(depth, "/blog/"), current("blog")))
    if feature("careers"):
        extra_nav.append('<a href="%s"%s>Careers</a>' % (href(depth, "/careers/"), current("careers")))

    return """
    <a class="skip" href="#main">Skip to content</a>
    <div class="top-wrap">
      <div class="utility">
        <div class="utility-inner">
          <p class="utility-note">Family-owned in Southern Oregon since 2017</p>
          <p class="utility-phones">%s</p>
        </div>
      </div>
      <header class="site-header" data-header>
        <a class="logo" href="%s">
          %s
          <span><span class="logo-word">Sunshine</span><span class="logo-sub">In Home Care</span></span>
        </a>
        <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav">Menu</button>
        <nav class="nav" id="site-nav" data-nav aria-label="Primary">
          <div class="nav-drop">
            <button type="button" aria-expanded="false">Services</button>
            <div class="dropdown">%s</div>
          </div>
          <div class="nav-drop">
            <button type="button" aria-expanded="false">About</button>
            <div class="dropdown">
              <a href="%s"%s>Our story</a>
              <a href="%s"%s>Meet the staff</a>
            </div>
          </div>
          %s
          %s
          %s
          <a href="%s"%s>FAQ</a>
          %s
        </nav>
        <div class="header-actions">
          <button class="btn btn-ghost js-call" type="button">Call Now</button>
          <a class="btn btn-primary" href="%s"><span class="wide-label">%s</span><span class="short-label">%s</span></a>
        </div>
      </header>
    </div>
    """ % (
        phone_lines(),
        href(depth, "/"),
        LOGO,
        "".join(service_links),
        href(depth, "/about/"),
        current("about"),
        href(depth, "/meet-the-staff/"),
        current("team"),
        process_html,
        locations_html,
        reviews_html,
        href(depth, "/faq/"),
        current("faq"),
        "".join(extra_nav),
        action_url,
        action_label,
        action_short,
    )


def explore_more(depth):
    items = []
    if feature("careers"):
        items.append('<li><a href="%s">Careers</a></li>' % href(depth, "/careers/"))
        items.append('<li><a href="%s">Apply</a></li>' % href(depth, "/careers/apply/"))
    if feature("blog"):
        items.append('<li><a href="%s">Articles</a></li>' % href(depth, "/blog/"))
    return "".join(items)


def page_extras(depth):
    parts = []
    analytics = str(ANALYTICS_ID or "")
    if re.fullmatch(r"G-[A-Z0-9]+", analytics):
        parts.append(
            '<script async src="https://www.googletagmanager.com/gtag/js?id=%s"></script>'
            "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','%s');</script>"
            % (analytics, analytics)
        )
    if feature("chatbot"):
        config = {
            "greeting": CHAT_PUBLIC.get("greeting") or "",
            "phone": CHAT_PUBLIC.get("handoffPhone") or "",
            "email": CHAT_PUBLIC.get("handoffEmail") or EMAIL,
        }
        parts.append(
            '<script type="application/json" id="sunshine-chat">%s</script>'
            % json.dumps(config).replace("<", "\\u003c")
        )
        parts.append('<script src="%s" defer></script>' % asset(depth, "js/chat.js"))
    return "\n".join(parts)


def footer(depth, section=""):
    action_url, action_label, _short = main_action(depth, section)
    services = "".join(
        '<li><a href="%s">%s</a></li>' % (href(depth, "/services/" + s["slug"] + "/"), esc(s["nav"]))
        for s in SERVICES
    )
    offices = []
    for o in OFFICES:
        offices.append(
            "<h2>%s</h2><p>%s<br>%s, OR %s<br>Fax %s<br>"
            '<a href="tel:%s">%s</a><br><a href="%s">Office details</a></p>'
            % (
                esc(o["city"]),
                esc(o["street"]),
                esc(o["city"]),
                o["zip"],
                o["fax"],
                o["tel"],
                o["phone"],
                href(depth, "/locations/" + o["slug"] + "/"),
            )
        )
    return """
    <footer class="site-footer">
      <div class="wrap footer-grid">
        <div>
          <a class="logo" href="%s" style="color:#fff">%s<span><span class="logo-word" style="color:#fff">Sunshine</span><span class="logo-sub" style="color:#d9d0c3">In Home Care LLC</span></span></a>
          <p>Family-owned non-medical home care since 2017. Personal care, dementia support, and 24-hour care at home in Josephine and Jackson Counties.</p>
          <p><a href="mailto:%s">%s</a></p>
        </div>
        <div>
          %s
        </div>
        <div>
          <h2>Explore</h2>
          <ul>
            <li><a href="%s">All services</a></li>
            %s
            <li><a href="%s">Our story</a></li>
            <li><a href="%s">Meet the staff</a></li>
            <li><a href="%s">How we work</a></li>
            %s
            <li><a href="%s">Contact</a></li>
            <li><a href="%s">Privacy</a></li>
          </ul>
        </div>
      </div>
      <div class="wrap fine-print">
        <p>%s is licensed, bonded, and insured. Care is non-medical private duty support and does not replace a physician, skilled home health, or hospice. Office hours are typically %s. Caregivers are available evenings, weekends, and overnight by arrangement.</p>
        <p>© <span data-year>2026</span> %s. All rights reserved.</p>
      </div>
    </footer>
    <div class="call-pop" id="call-pop" role="dialog" aria-modal="true" aria-labelledby="call-pop-title" hidden>
      <div class="call-pop-card">
        <h2 id="call-pop-title">Call the office nearest you</h2>
        %s
        <div class="btn-row"><button class="btn btn-ghost" type="button" data-close-call>Close</button></div>
      </div>
    </div>
    <div class="mobile-bar">
      <button class="btn btn-ghost js-call" type="button">Call Now</button>
      <a class="btn btn-primary" href="%s">%s</a>
    </div>
    """ % (
        href(depth, "/"),
        LOGO,
        EMAIL,
        EMAIL,
        "".join(offices),
        href(depth, "/services/"),
        services,
        href(depth, "/about/"),
        href(depth, "/meet-the-staff/"),
        href(depth, "/how-we-work/"),
        explore_more(depth),
        href(depth, "/contact/"),
        href(depth, "/privacy/"),
        esc(CONTENT["businessName"]),
        esc(hours_clause()),
        esc(CONTENT["businessName"]),
        phone_sheet(),
        action_url,
        action_label,
    )


def shell(page, body, schemas):
    depth = page["depth"] if "depth" in page else depth_of(page["url"])
    preload = ""
    if page.get("preload"):
        preload = '<link rel="preload" as="image" href="%s">' % asset(depth, page["preload"])
    blocks = "\n".join(ld(s) for s in schemas)
    return """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>%s</title>
  <meta name="description" content="%s">
  <link rel="canonical" href="%s">
  <meta name="theme-color" content="#1a463e">
  <meta property="og:type" content="website">
  <meta property="og:title" content="%s">
  <meta property="og:description" content="%s">
  <meta property="og:url" content="%s">
  <meta property="og:image" content="%s/images/hero.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="%s" type="image/svg+xml">
  <link rel="manifest" href="%s">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,560;0,9..144,640;1,9..144,560&family=Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="%s">
  %s
  %s
</head>
<body>
  %s
  <main id="main">
    %s
  </main>
  %s
  %s
  <script src="%s" defer></script>
</body>
</html>
""" % (
        esc(page["title"]),
        esc(page["description"]),
        BASE + page["url"],
        esc(page["title"]),
        esc(page["description"]),
        BASE + page["url"],
        BASE,
        asset(depth, "favicon.svg"),
        asset(depth, "site.webmanifest"),
        asset(depth, "css/styles.css"),
        preload,
        blocks,
        header(depth, page["section"]),
        body,
        footer(depth, page["section"]),
        page_extras(depth),
        asset(depth, "js/main.js"),
    )


def side_card(depth):
    return """
    <aside class="side-card">
      <h2>Talk with a local office</h2>
      %s
      <a class="btn btn-primary" href="%s">Schedule a Free In-Home Consultation</a>
      <button class="btn btn-ghost js-call" type="button">Call Now</button>
      <ul class="checklist">
        <li>Family-owned since 2017</li>
        <li>Licensed, bonded, and insured</li>
        <li>Nurse-supervised training</li>
        <li>Background-checked caregivers</li>
        <li>Free in-home consultation</li>
      </ul>
    </aside>
    """ % (phone_stack(), href(depth, "/contact/"))


def related_services(depth, current_slug):
    links = []
    for s in SERVICES:
        if s["slug"] == current_slug:
            continue
        links.append(
            '<li><a href="%s">%s</a></li>' % (href(depth, "/services/" + s["slug"] + "/"), esc(s["nav"]))
        )
    return '<ul class="related">%s</ul>' % "".join(links)


def service_body(s):
    url = "/services/" + s["slug"] + "/"
    depth = depth_of(url)
    items = "".join("<li>%s</li>" % esc(item) for item in s["included"])
    crumbs = crumbs_html(
        depth,
        [("Home", "/"), ("Services", "/services/"), (s["name"], None)],
    )
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Non-medical home care</p>
        <h1>%s</h1>
        <p class="lede">%s</p>
        <div class="btn-row">
          <a class="btn btn-primary" href="#request">Schedule a Free In-Home Consultation</a>
          <button class="btn btn-ghost js-call" type="button">Call Now</button>
        </div>
      </div>
    </header>
    <section class="section">
      <div class="wrap two-col">
        <div class="prose">
          <img src="%s" width="%s" height="%s" alt="%s">
          <h2>What this care includes</h2>
          <ul class="checklist">%s</ul>
          <h2>Who it helps</h2>
          <p>%s</p>
          <h2>Home care in Grants Pass and Medford</h2>
          <p>%s</p>
          <h2>How the match is made</h2>
          <p>%s</p>
          <p>The path is the same for every service: call or send the form, sit down for a <a href="%s">free in-home assessment</a>, leave with a written plan and a price, then meet a caregiver chosen for the person, not pulled from a random list.</p>
        </div>
        %s
      </div>
    </section>
    <section class="section band">
      <div class="wrap">
        <h2>Related care</h2>
        %s
      </div>
    </section>
    %s
    """ % (
        crumbs,
        esc(s["h1"]),
        esc(s["lead"]),
        asset(depth, s["image"]),
        *( (1600, 900) if s["image"].endswith(("porch.jpg", "hero.jpg")) else (1600, 1066) ),
        esc(s["alt"]),
        items,
        esc(s["who"]),
        esc(s["local"]),
        esc(s["more"]),
        href(depth, "/how-we-work/"),
        side_card(depth),
        related_services(depth, s["slug"]),
        request_section(care=s["name"]),
    )


def service_schema(s):
    url = "/services/" + s["slug"] + "/"
    return [
        crumbs_ld([("Home", "/"), ("Services", "/services/"), (s["name"], None)], url),
        {
            "@context": "https://schema.org",
            "@type": "Service",
            "name": s["name"],
            "serviceType": s["name"] + " — non-medical in-home care",
            "description": s["description"],
            "url": BASE + url,
            "provider": org_ref(),
            "areaServed": [o["city"] + ", OR" for o in OFFICES],
            "image": BASE + "/" + s["image"],
        },
    ]


def home_process(depth):
    return """
    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <p class="eyebrow">Four steps</p>
            <h2>How care actually starts.</h2>
          </div>
          <p>No mystery intake. You always know what happens next.</p>
        </div>
        <ol class="steps">
          <li><h3>Call or send the form</h3><p>Tell us who needs help, which town, and how soon. If today matters, call.</p></li>
          <li><h3>Free in-home assessment</h3><p>A coordinator visits, meets your person, and looks at the routine and the house.</p></li>
          <li><h3>A plan and a price</h3><p>You get a written care plan and a clear rate before anyone is scheduled.</p></li>
          <li><h3>A careful match</h3><p>We introduce a background-checked caregiver. If the fit is off, we rematch.</p></li>
        </ol>
        <p><a class="btn btn-primary" href="%s">See the full process</a></p>
      </div>
    </section>
    """ % href(depth, "/how-we-work/")


def home_reviews(depth, quotes):
    return """
    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <p class="eyebrow">What families say</p>
            <h2>Flexibility, communication, and people who stay.</h2>
          </div>
          <p>Public listings for Sunshine commonly sit in the high 4s. These are published comments, not rewritten slogans.</p>
        </div>
        <div class="quotes">%s</div>
        <p><a class="btn btn-ghost" href="%s">More reviews and care stories</a></p>
      </div>
    </section>
    """ % (quotes, href(depth, "/testimonials/"))


def home_promo(depth):
    if not (feature("careers") and feature("prominentCtas")):
        return ""
    return """
    <section class="section">
      <div class="wrap">
        <div class="cta-band">
          <div>
            <h2>Work with a local team.</h2>
            <p>Caregiver jobs, training, and a straight answer about which shifts are open.</p>
          </div>
          <div class="btn-row">
            <a class="btn btn-light" href="%s">See careers</a>
            <a class="btn btn-ghost-light" href="%s">Apply</a>
          </div>
        </div>
      </div>
    </section>
    """ % (href(depth, "/careers/"), href(depth, "/careers/apply/"))


def calendly_paragraph():
    url = str(CALENDLY_URL or "").strip()
    if not re.match(r"https://(www\.)?(calendly\.com|cal\.com)/", url):
        return ""
    return '<p><a href="%s" rel="noopener noreferrer">Pick a time for a call</a></p>' % esc(url)


def home_body():
    depth = 0
    cards = []
    for s in SERVICES:
        cards.append(
            """
            <article class="card">
              <img src="%s" width="1600" height="1066" alt="%s" loading="lazy">
              <div class="card-body">
                <h3>%s</h3>
                <p>%s</p>
                <a class="more" href="%s">Learn about %s</a>
              </div>
            </article>
            """
            % (
                s["image"],
                esc(s["alt"]),
                esc(s["nav"]),
                esc(s["lead"][:150].rsplit(" ", 1)[0]) + "…",
                href(depth, "/services/" + s["slug"] + "/"),
                esc(s["nav"]),
            )
        )
    offices = []
    for o in OFFICES:
        offices.append(
            """
            <article class="loc-card">
              <h3>Home care in %s</h3>
              <p>%s<br>%s, OR %s</p>
              <p><a href="tel:%s">%s</a></p>
              <a class="btn btn-light" href="%s">%s office</a>
            </article>
            """
            % (
                esc(o["city"]),
                esc(o["street"]),
                esc(o["city"]),
                o["zip"],
                o["tel"],
                o["phone"],
                href(depth, "/locations/" + o["slug"] + "/"),
                esc(o["city"]),
            )
        )
    quotes = quote_cards(CONTENT["testimonials"][:2])
    faq_preview = []
    for q, a in faq_pairs()[:4]:
        faq_preview.append("<details><summary>%s</summary><p>%s</p></details>" % (esc(q), esc(a)))
    phones = "".join(
        '<a href="tel:%s">%s %s</a>' % (o["tel"], esc(o["city"]), o["phone"])
        for o in OFFICES
    )
    return """
    <section class="hero">
      <div class="wrap hero-grid">
        <div>
          <p class="eyebrow">Josephine and Jackson Counties</p>
          <h1>%s</h1>
          <p class="tagline">%s</p>
          <p class="lede">%s</p>
          <div class="btn-row">
            <a class="btn btn-primary" href="#request">Schedule a Free In-Home Consultation</a>
            <button class="btn btn-ghost js-call" type="button">Call Now</button>
          </div>
          <ul class="hero-points">
            <li>Free in-home visit</li>
            <li>From about 3 hours to 24/7</li>
            <li>Nurse-supervised training</li>
            <li>Non-medical private duty</li>
          </ul>
          %s
        </div>
        <div class="hero-media">
          <img src="images/hero.jpg" width="1600" height="900" alt="A caregiver and an older woman looking through a photo album on a sunlit sofa" fetchpriority="high">
          <aside class="hero-card">
            <p>Call a local office</p>
            %s
          </aside>
        </div>
      </div>
    </section>
    <div class="wrap trust">
      <article><strong>Since 2017</strong><span>Family-owned by Ranna Krawczyk. Not a national franchise.</span></article>
      <article><strong>Licensed & insured</strong><span>Licensed, bonded, and insured, with background-checked caregivers.</span></article>
      <article><strong>Nurse oversight</strong><span>A nurse leads training in medication support, delegation, and home safety.</span></article>
      <article><strong>A real match</strong><span>Personality, schedule, and skills — then a rematch if the fit is wrong.</span></article>
      <article><strong>Flexible hours</strong><span>Short visits, weekends, recovery care, overnights, and 24/7.</span></article>
    </div>
    %s
    <section class="section">
      <div class="wrap split">
        <img src="images/porch.jpg" width="1600" height="900" alt="An older couple and a caregiver talking over coffee on a craftsman porch" loading="lazy">
        <div>
          <p class="eyebrow">Our story</p>
          <h2>A local team that stays through the hard weeks.</h2>
          <p class="quote">"I'm honored that you're considering us to help care for your loved ones."</p>
          <p class="quote-by">Ranna Krawczyk, owner and founder</p>
          <p>Families who write about Sunshine talk about flexibility, straight communication, and caregivers who become part of the household. That is the standard the Grants Pass and Medford offices hire and train for.</p>
          <p><a class="btn btn-ghost" href="%s">Read our story</a> <a class="btn btn-ghost" href="%s">Meet the staff</a></p>
        </div>
      </div>
    </section>
    <section class="section band">
      <div class="wrap">
        <div class="section-head">
          <div>
            <p class="eyebrow">Care at home</p>
            <h2>Help that follows the person, not a package.</h2>
          </div>
          <p>Start with one need. Add more later. Every plan begins with a free visit and a written price.</p>
        </div>
        <div class="cards">%s</div>
      </div>
    </section>
    %s
    <section class="section band">
      <div class="wrap">
        <div class="section-head">
          <div>
            <p class="eyebrow">Local offices</p>
            <h2>Local numbers. Care at the house.</h2>
          </div>
          <p>The offices are where you reach a coordinator. The care happens at home.</p>
        </div>
        <div class="loc-grid">%s</div>
      </div>
    </section>
    %s
    <section class="section band">
      <div class="wrap-narrow">
        <div>
          <p class="eyebrow">Questions families ask first</p>
          <h2>Cost, hours, and what "non-medical" means.</h2>
          <div class="faq">%s</div>
          <p><a href="%s">Read the full FAQ</a></p>
        </div>
      </div>
    </section>
    %s
    %s
    """ % (
        esc(CONTENT["heroTitle"]),
        esc(CONTENT["tagline"]),
        esc(CONTENT["heroLede"]),
        '<p class="job-line">Looking for caregiver work? <a href="%s">Apply here</a></p>' % href(depth, "/careers/apply/") if feature("careers") else "",
        phones,
        request_section(),
        href(depth, "/about/"),
        href(depth, "/meet-the-staff/"),
        "".join(cards),
        home_process(depth) if feature("howItWorks") else "",
        "".join(offices),
        home_reviews(depth, quotes) if feature("testimonials") else "",
        "".join(faq_preview),
        href(depth, "/faq/"),
        home_promo(depth),
        cta(depth),
    )


def services_body():
    url = "/services/"
    depth = depth_of(url)
    cards = []
    for s in SERVICES:
        cards.append(
            """
            <article class="card">
              <img src="%s" width="1600" height="1066" alt="%s" loading="lazy">
              <div class="card-body">
                <h3>%s</h3>
                <p>%s</p>
                <a class="more" href="%s">Explore %s</a>
              </div>
            </article>
            """
            % (
                asset(depth, s["image"]),
                esc(s["alt"]),
                esc(s["name"]),
                esc(s["lead"]),
                href(depth, "/services/" + s["slug"] + "/"),
                esc(s["nav"]),
            )
        )
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Non-medical private duty</p>
        <h1>In-home care services for real weeks, not a brochure list.</h1>
        <p class="lede">Choose the help that matches this month. Personal care, dementia support, recovery, companionship, meals, respite, and 24-hour care can stand alone or be combined after the free in-home visit.</p>
      </div>
    </header>
    <section class="section">
      <div class="wrap cards">%s</div>
    </section>
    <section class="section band">
      <div class="wrap two-col">
        <div class="prose">
          <h2>What Sunshine does not do</h2>
          <p>Saying this clearly is part of being trustworthy. Sunshine is not a doctor's office, a skilled home-health agency, or a hospice. Caregivers do not diagnose, prescribe, give injections, provide wound care, or deliver physical therapy.</p>
          <p>Medication help is reminders, plus tasks a nurse has trained and delegated. A nurse oversees that training, along with home-safety training. If a hospice nurse or a home-health therapist is already visiting, Sunshine handles the hours around those visits: meals, bathing, company, and a safe house.</p>
          <h2>Where care is provided</h2>
          <p>Services are available from the <a href="%s">Grants Pass</a> and <a href="%s">Medford</a> offices, in the client's home across Josephine and Jackson Counties. The <a href="%s">consultation</a> confirms the address before anyone is scheduled.</p>
        </div>
        %s
      </div>
    </section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Services", None)]),
        "".join(cards),
        href(depth, "/locations/grants-pass/"),
        href(depth, "/locations/medford/"),
        href(depth, "/how-we-work/"),
        side_card(depth),
        cta(depth),
    )


def about_body():
    url = "/about/"
    depth = depth_of(url)
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Family-owned since 2017</p>
        <h1>Sunshine was built by a local owner, not a franchise map.</h1>
        <p class="lede">Ranna Krawczyk founded Sunshine In Home Care LLC in 2017 so Southern Oregon families could get steady, personal help at home. The company is still family-owned, with offices in Grants Pass and Medford.</p>
      </div>
    </header>
    <section class="section">
      <div class="wrap split">
        <img src="%s" width="1600" height="900" alt="A caregiver visiting with an older couple on a sunny front porch">
        <div class="prose">
          <p class="quote">"I'm honored that you're considering us to help care for your loved ones."</p>
          <p class="quote-by">Ranna Krawczyk, owner and founder</p>
          <p>The line the company has used from the beginning still describes the work: to care for those who once cared for us is one of the highest honors. That is a standard for how a caregiver knocks on a door, not a slogan for a billboard.</p>
          <p>Sunshine is a small team on purpose. Families tend to reach a person who already knows the case. Caregivers are hired for reliability and kindness, then trained before they are left alone with someone. A nurse oversees training in medication management, delegation, and home safety, and training continues after the first week.</p>
        </div>
      </div>
    </section>
    <section class="section band">
      <div class="wrap">
        <h2>What the offices are measured by</h2>
        <div class="values">
          <article class="value"><h3>Dignity</h3><p>Help is offered in the person's own routine. The caregiver does not take over the parts of the day the person still wants to do.</p></article>
          <article class="value"><h3>Straight answers</h3><p>You hear the price, the hours, and the limits of non-medical care before a shift is booked. If home is no longer the safe place, the coordinator says that.</p></article>
          <article class="value"><h3>Consistency</h3><p>Matching favors a caregiver who can stay, not a parade of new faces. When a change is unavoidable, the family hears it from the office first.</p></article>
          <article class="value"><h3>Flexibility</h3><p>Three hours, a weekend, a month of recovery, or 24-hour care. The plan is allowed to change when the person changes.</p></article>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap prose">
        <h2>The people who do the work</h2>
        <p>Caregivers are background-checked and trained in personal care, dementia-aware communication, and home safety. They are not interchangeable. The match considers humor, quiet, language, pets, smoking households, and whether the shift is a morning in Medford or an overnight in Grants Pass.</p>
        <p>Office coordinators build the schedule and stay available when a visit needs to move. Families who have reviewed Sunshine publicly mention that communication, including staff who pick up the phone and solve the problem while the family is still on the line.</p>
        <p>A photograph of Ranna and the working team belongs with their names. Until those pictures are ready, <a href="%s">Meet the staff</a> holds a place for each person. The scenes on this page show the kind of visit Sunshine is hired to provide. They are not photos of specific clients.</p>
        <p><a class="btn btn-primary" href="%s">Schedule a Free In-Home Consultation</a> <a class="btn btn-ghost" href="%s">Meet the staff</a> <a class="btn btn-ghost" href="%s">Caregiver jobs</a></p>
      </div>
    </section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("About", None)]),
        asset(depth, "images/porch.jpg"),
        href(depth, "/meet-the-staff/"),
        href(depth, "/contact/"),
        href(depth, "/meet-the-staff/"),
        href(depth, "/careers/"),
        cta(depth),
    )


def process_body():
    url = "/how-we-work/"
    depth = depth_of(url)
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Free, and at your house</p>
        <h1>How a free in-home consultation becomes a care plan.</h1>
        <p class="lede">Four steps. You will know the price and the person before care begins. If you need help the same day, call Grants Pass or Medford directly.</p>
        <div class="btn-row">
          <a class="btn btn-primary" href="%s">Schedule a Free In-Home Consultation</a>
          <button class="btn btn-ghost js-call" type="button">Call Now</button>
        </div>
      </div>
    </header>
    <section class="section">
      <div class="wrap">
        <ol class="steps">
          <li><h3>Call or send the form</h3><p>Share who needs care, the town, and what prompted the call. A discharge date or a trip next Friday belongs in the first sentence.</p></li>
          <li><h3>Free in-home assessment</h3><p>A coordinator visits, meets the person, and walks through a normal day: morning, meals, medications, stairs, pets, and who else is involved.</p></li>
          <li><h3>A written plan and a price</h3><p>You get the recommended hours, what the caregiver will and will not do, and the rate. No obligation to start.</p></li>
          <li><h3>Caregiver matching</h3><p>Background-checked caregivers are introduced for fit. Care begins when you say yes. If the match fails, the office rematches.</p></li>
        </ol>
      </div>
    </section>
    <section class="section band">
      <div class="wrap two-col">
        <div class="prose">
          <img src="%s" width="1600" height="1066" alt="Three adults reviewing a notebook together during an in-home care consultation">
          <h2>What to have ready</h2>
          <ul class="checklist">
            <li>A current medication list, even if you only want reminders</li>
            <li>The usual daily schedule and the hours that worry you most</li>
            <li>Names of doctors, hospice, or home health already involved</li>
            <li>A long-term care policy, if you have one</li>
            <li>Anything a caregiver must know: falls, wandering, diet, pets, smoking</li>
          </ul>
          %s
          <h2>After care starts</h2>
          <p>The coordinator checks in. Schedules can move for appointments and family visits. If needs grow, hours grow. If needs shrink after recovery, hours shrink. You should not have to re-explain the whole story every time you call the office.</p>
        </div>
        %s
      </div>
    </section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("How we work", None)]),
        href(depth, "/contact/"),
        asset(depth, "images/consultation.jpg"),
        pricing_block() if feature("pricing") else "",
        side_card(depth),
        cta(depth),
    )


def pricing_block():
    return "<h2>%s</h2>%s" % (esc(PRICING.get("title") or "What to expect"), rich_text(PRICING.get("body") or ""))


def reviews_body():
    url = "/testimonials/"
    depth = depth_of(url)
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Public words, plus the work behind them</p>
        <h1>Reviews from families, and the situations behind them.</h1>
        <p class="lede">Sunshine's public listings commonly rate in the high 4s. The comments repeat the same themes: flexible schedules, communication that actually answers the phone, and relationships that last past the first hard week.</p>
      </div>
    </header>
    <section class="section">
      <div class="wrap quotes">%s</div>
    </section>
    <section class="section band">
      <div class="wrap prose">
        <h2>Situations families bring to the first call</h2>
        <p>These are patterns from the work, not quotations and not case files. A daughter in Medford needs three mornings a week because her father's shower has become a fall risk and she cannot leave work at 8 a.m. A Grants Pass spouse asks for two afternoons so she can go to her own appointments without leaving her husband, who has dementia, alone with the stove. A family coming home from a Grants Pass or Medford hospital wants someone in the house for the first five nights. A son who lives out of state wants one caregiver, a written update, and a phone that is answered.</p>
        <p>If that sounds like your week, start with a <a href="%s">free in-home consultation</a>. The offices can also point you to the public review profiles if you want to read more before you call.</p>
      </div>
    </section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Reviews", None)]),
        quote_cards(CONTENT["testimonials"]),
        href(depth, "/contact/"),
        cta(depth),
    )


def locations_body():
    url = "/locations/"
    depth = depth_of(url)
    cards = []
    for o in OFFICES:
        cards.append(
            """
            <article class="card">
              <div class="card-body">
                <h3>%s</h3>
                <p>%s<br>%s, OR %s<br>%s</p>
                <p><a href="tel:%s">%s</a></p>
                <p>%s</p>
                <a class="more" href="%s">Home care in %s</a>
              </div>
            </article>
            """
            % (
                esc(o["city"]),
                esc(o["street"]),
                esc(o["city"]),
                o["zip"],
                esc(o.get("county") or "Southern Oregon"),
                o["tel"],
                o["phone"],
                map_link(o),
                href(depth, "/locations/" + o["slug"] + "/"),
                esc(o["city"]),
            )
        )
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Service area</p>
        <h1>%s</h1>
        <p class="lede">Two offices. One family-owned agency. Care is delivered in the home across Josephine and Jackson Counties.</p>
      </div>
    </header>
    <section class="section">
      <div class="wrap cards">%s</div>
    </section>
    <section class="section band">
      <div class="wrap prose">
        <h2>Towns we regularly reach</h2>
        <p>From Grants Pass: Merlin, Rogue River, Cave Junction, Wilderville, Murphy, Selma, Williams, Wolf Creek, and the Illinois Valley. From Medford: Ashland, Central Point, Eagle Point, White City, Phoenix, Talent, Jacksonville, Gold Hill, and Shady Cove.</p>
        <p>If you live between these towns, call the nearest office and give the address. A coordinator would rather confirm the drive before you take time for a consultation.</p>
        <p>Looking for a service first? Start with <a href="%s">personal care</a>, <a href="%s">dementia care</a>, or <a href="%s">24/7 care</a>, then choose the office.</p>
      </div>
    </section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Locations", None)]),
        esc("Home care offices in %s." % city_list()),
        "".join(cards),
        href(depth, "/services/personal-care/"),
        href(depth, "/services/alzheimers-dementia-care/"),
        href(depth, "/services/live-in-care/"),
        cta(depth),
    )


LOCATION_COPY = {
    "grants-pass": {
        "h1": "Home care in Grants Pass, Oregon",
        "lead": "The Grants Pass office at 777 NE 7th Street supports families across Josephine County who want a parent, spouse, or neighbor to stay in their own house.",
        "story": "Grants Pass families often call when the house still works and the mornings do not. A parent near downtown, out in Merlin, or up the Illinois Valley may be safe at noon and unsteady in the shower at 7 a.m. Sunshine sends a caregiver to that house. The office on NE 7th Street is where you reach a coordinator, drop off paperwork, or ask for a schedule change. It is not a clinic and not a place care is delivered.",
        "day": "A typical Grants Pass plan might be three weekday mornings of personal care, an added afternoon of companionship, and a weekend check so an adult child in another town can exhale. Dementia care, surgery recovery, and 24-hour coverage are scheduled from this same office when the house calls for them. Caregivers learn the local pharmacies, the clinics, and the roads between Grants Pass, Rogue River, and Cave Junction.",
    },
    "medford": {
        "h1": "Home care in Medford, Oregon",
        "lead": "The Medford office at 107 E Main Street coordinates in-home care across the Rogue Valley, from Ashland and Jacksonville to Eagle Point, White City, and Shady Cove.",
        "story": "Medford is where many Rogue Valley specialists are, and it is where adult children often live while a parent is still in Central Point, Phoenix, or Talent. The office at 107 E Main Street is the place to start that conversation. Care itself happens in the living room: meals, bathing, a ride back from an appointment, or an overnight after a discharge.",
        "day": "Valley schedules have to survive traffic and a long specialist day. A caregiver might cook breakfast in east Medford, drive to a follow-up, and still leave the kitchen fit to use. Families in Ashland and Jacksonville use the same Medford team when they want one agency that already knows both ends of the valley. Short visits, respite for a spouse, and 24-hour care are all arranged from this office.",
    },
}


def location_copy(o):
    preset = LOCATION_COPY.get(o["slug"])
    if preset:
        return preset
    city = o["city"]
    intro = (o.get("intro") or "").strip()
    return {
        "h1": "Home care in %s, Oregon" % city,
        "lead": intro or "The %s office coordinates in-home care for families who want to stay in their own home." % city,
        "story": "Care is delivered in the house. This office is where you reach a coordinator, ask about the schedule, or start a free consultation.",
        "day": "Some families need a few mornings a week. Others need evenings, weekends, or around-the-clock coverage. The coordinator will say whether the address is in range before a visit is booked.",
    }


def location_body(o):
    url = "/locations/" + o["slug"] + "/"
    depth = depth_of(url)
    copy = location_copy(o)
    others = []
    for other in OFFICES:
        if other["slug"] == o["slug"]:
            continue
        others.append(
            '<a href="%s">%s</a>' % (href(depth, "/locations/" + other["slug"] + "/"), esc(other["city"]))
        )
    services = "".join(
        '<li><a href="%s">%s</a></li>' % (href(depth, "/services/" + s["slug"] + "/"), esc(s["nav"]))
        for s in SERVICES
    )
    towns = ", ".join(o["communities"])
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">%s</p>
        <h1>%s</h1>
        <p class="lede">%s</p>
        <div class="btn-row">
          <a class="btn btn-primary" href="tel:%s">Call %s</a>
          <a class="btn btn-ghost" href="#request">Schedule a Free In-Home Consultation</a>
        </div>
      </div>
    </header>
    <section class="section">
      <div class="wrap two-col">
        <div class="prose">
          <h2>The %s office</h2>
          <p><strong>%s</strong><br>%s<br>%s, OR %s<br>Phone <a href="tel:%s">%s</a><br>Fax %s<br>Email <a href="mailto:%s">%s</a></p>
          <p class="hours">Office hours are typically %s. Caregivers from this office are available evenings, weekends, and overnight when the plan calls for it.</p>
          <p>%s</p>
          <h2>Why families in %s call</h2>
          <p>%s</p>
          <h2>A week of care in %s</h2>
          <p>%s</p>
          <h2>What this office arranges</h2>
          <ul class="checklist">%s</ul>
          <h2>Communities around %s</h2>
          <p>Care from this office commonly reaches %s. Call before you assume a rural address is outside the area. The answer is a yes, a no, or a note about drive time, and you will get it before a visit is booked.</p>
          <p>Other Sunshine offices: %s.</p>
        </div>
        %s
      </div>
    </section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Locations", "/locations/"), (o["city"], None)]),
        esc(o.get("county") or "Service area"),
        esc(copy["h1"]),
        esc(copy["lead"]),
        o["tel"],
        o["phone"],
        esc(o["city"]),
        esc(CONTENT["businessName"]),
        esc(o["street"]),
        esc(o["city"]),
        o["zip"],
        o["tel"],
        o["phone"],
        o["fax"],
        EMAIL,
        EMAIL,
        esc(hours_clause()),
        map_link(o),
        esc(o["city"]),
        esc(copy["story"]),
        esc(o["city"]),
        esc(copy["day"]),
        services,
        esc(o["city"]),
        esc(towns),
        " and ".join(others) if others else "this is the only office listed",
        side_card(depth),
        request_section(office="%s office" % o["city"]),
    )


def contact_body():
    url = "/contact/"
    depth = depth_of(url)
    cards = []
    for o in OFFICES:
        cards.append(
            """
            <article class="loc-card">
              <h3>%s</h3>
              <p>%s<br>%s, OR %s</p>
              <p><a href="tel:%s">%s</a><br>Fax %s</p>
              <p>%s</p>
            </article>
            """
            % (
                esc(o["city"]),
                esc(o["street"]),
                esc(o["city"]),
                o["zip"],
                o["tel"],
                o["phone"],
                o["fax"],
                map_link(o),
            )
        )
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Free consultation</p>
        <h1>Call now, or ask for a free in-home visit.</h1>
        <p class="lede">%s</p>
      </div>
    </header>
    <section class="section band">
      <div class="wrap two-col">
        <div class="panel">%s</div>
        <div class="prose">
          <h2>What happens after you reach us</h2>
          <ol>
            <li>We confirm the town and whether the address is in range.</li>
            <li>We set a free in-home assessment at a time the person can be present.</li>
            <li>You receive a written plan and a price. Care starts only if you want it to.</li>
          </ol>
          <p>Email <a href="mailto:%s">%s</a> if you would rather write first. Office hours are typically %s. Care can still be scheduled for evenings and weekends.</p>
          %s
          %s
          <p>Read <a href="%s">how the consultation works</a> or the <a href="%s">cost and hours FAQ</a> before you call if that would help.</p>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap loc-grid">%s</div>
    </section>
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Contact", None)]),
        esc(CONTENT["contactLede"]),
        consult_form(),
        EMAIL,
        EMAIL,
        esc(hours_clause()),
        emergency_paragraph(),
        calendly_paragraph(),
        href(depth, "/how-we-work/"),
        href(depth, "/faq/"),
        "".join(cards),
    )


def faq_body():
    url = "/faq/"
    depth = depth_of(url)
    items = []
    for q, a in faq_pairs():
        items.append("<details><summary>%s</summary><p>%s</p></details>" % (esc(q), esc(a)))
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Straight answers</p>
        <h1>Questions families ask before they call.</h1>
        <p class="lede">Cost, minimum hours, the service area, payment, matching, and the line between non-medical care and home health. If your question is not here, call. A person answers.</p>
      </div>
    </header>
    <section class="section">
      <div class="wrap-narrow faq">%s</div>
    </section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("FAQ", None)]),
        "".join(items),
        cta(depth),
    )


def careers_body():
    url = "/careers/"
    depth = depth_of(url)
    headline = CAREERS_PAGE.get("headline") or "Caregiver jobs with a family-owned agency."
    lede = CAREERS_PAGE.get("lede") or "Sunshine hires people who show up, speak kindly, and can be trusted in someone else's kitchen. Training is provided. A nurse oversees medication, delegation, and home-safety training."
    why = rich_text(CAREERS_PAGE.get("why") or "")
    benefits = ""
    if feature("benefits") and feature("careers"):
        cards = "".join(
            '<article class="value"><strong>%s</strong><p>%s</p></article>' % (esc(item.get("title") or ""), esc(item.get("body") or ""))
            for item in BENEFITS
        )
        benefits = '<section class="section band"><div class="wrap"><h2>What working here includes</h2><div class="values">%s</div></div></section>' % cards
    stories = ""
    if feature("caregiverStories") and feature("careers") and STORIES:
        blocks = []
        for story in STORIES:
            blocks.append(
                "<article class=\"card\"><div class=\"card-body\"><h3>%s</h3><p>%s</p>%s</div></article>"
                % (esc(story.get("title") or ""), esc(story.get("summary") or ""), rich_text(story.get("body") or ""))
            )
        stories = '<section class="section"><div class="wrap"><h2>A day in the work</h2><div class="cards">%s</div></div></section>' % "".join(blocks)
    referral = ""
    if feature("referralProgram") and feature("careers"):
        referral = """
        <section class="section band">
          <div class="wrap two-col">
            <div class="prose"><h2>%s</h2>%s</div>
            <div class="panel">%s</div>
          </div>
        </section>
        """ % (esc(REFERRAL.get("title") or "Refer a caregiver"), rich_text(REFERRAL.get("body") or ""), referral_form(depth))
    apply_link = ""
    if feature("careers"):
        apply_link = '<p><a class="btn btn-primary" href="%s">Start your application</a></p>' % href(depth, "/careers/apply/")
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">%s</p>
        <h1>%s</h1>
        <p class="lede">%s</p>
        %s
      </div>
    </header>
    <section class="section">
      <div class="wrap prose">
        <h2>What the work is</h2>
        <p>Caregivers provide non-medical support in private homes: personal care, companionship, meals, light housekeeping, errands, and transportation. Some shifts are a few hours. Others are overnights, weekends, or live-in. You are matched to clients the same way clients are matched to you. A bad fit is corrected, not ignored.</p>
        %s
        <h2>What we look for</h2>
        <ul class="checklist">
          <li>A reliable way to get to homes in your area</li>
          <li>Clear communication with the office and the family</li>
          <li>Patience with dementia, recovery, and slow mornings</li>
          <li>Willingness to complete background screening and training</li>
          <li>Respect for the fact that you are a guest in the house</li>
        </ul>
        <p>Experience helps and is not always required. The office would rather teach a dependable person than hire a résumé that does not show up. Pay and openings change, so ask what is current when you apply.</p>
        <h2>How to apply</h2>
        <p>Use the application, or call the office nearest you and say you want to work. Please do not visit a client's home to drop off an application.</p>
        %s
      </div>
    </section>
    %s
    %s
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Careers", None)]),
        esc(city_list()),
        esc(headline),
        esc(lede),
        apply_link,
        why,
        apply_link,
        benefits,
        stories,
        referral,
    )


def referral_form(depth):
    return """
    <form class="form" data-sunshine-form="referral" novalidate>
      <h2>Send a name</h2>
      <p class="hp" aria-hidden="true"><label>Company<input name="company" tabindex="-1" autocomplete="off"></label></p>
      <label>Your name<input name="name" required autocomplete="name"></label>
      <label>Your phone<input name="phone" type="tel" required autocomplete="tel"></label>
      <label>Your email<input name="email" type="email" required autocomplete="email"></label>
      <label>Their name<input name="candidateName" required></label>
      <label>Their phone<input name="candidatePhone" type="tel" required></label>
      <label>Why you recommend them<textarea name="message" required></textarea></label>
      <button class="btn btn-primary" type="submit">Send referral</button>
    </form>
    """


def application_body():
    url = "/careers/apply/"
    depth = depth_of(url)
    offices = "".join('<option>%s</option>' % esc(office["city"]) for office in OFFICES)
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Careers</p>
        <h1>Apply to work with Sunshine.</h1>
        <p class="lede">Tell us how to reach you, where you can work, and which hours suit you. It takes a few minutes, and you do not need a resume. A person at the office reads every application.</p>
      </div>
    </header>
    <section class="section">
      <div class="wrap-narrow">
        <form class="form" id="apply" data-sunshine-form="application" enctype="multipart/form-data" novalidate>
          <p class="hp" aria-hidden="true"><label>Company<input name="company" tabindex="-1" autocomplete="off"></label></p>
          <h2>The basics</h2>
          <div class="form-row">
            <label>Your name<input name="name" required autocomplete="name"></label>
            <label>Phone<input name="phone" type="tel" required autocomplete="tel" inputmode="tel"></label>
          </div>
          <div class="form-row">
            <label>Email<input name="email" type="email" required autocomplete="email"></label>
            <label>City you live in<input name="city" required autocomplete="address-level2"></label>
          </div>
          <fieldset>
            <legend>When you can work</legend>
            <label class="check"><input type="checkbox" name="availability" value="Weekday mornings"> Weekday mornings</label>
            <label class="check"><input type="checkbox" name="availability" value="Weekday afternoons"> Weekday afternoons</label>
            <label class="check"><input type="checkbox" name="availability" value="Evenings"> Evenings</label>
            <label class="check"><input type="checkbox" name="availability" value="Overnights"> Overnights</label>
            <label class="check"><input type="checkbox" name="availability" value="Weekends"> Weekends</label>
            <label class="check"><input type="checkbox" name="availability" value="Live-in"> Live-in</label>
          </fieldset>
          <div class="form-row">
            <label>Are you authorized to work in the United States?
              <select name="workAuthorized" required><option value="">Select</option><option value="yes">Yes</option><option value="no">No</option></select>
            </label>
            <label>Will you complete a background check?
              <select name="backgroundCheck" required><option value="">Select</option><option value="yes">Yes</option><option value="no">No</option></select>
            </label>
          </div>
          <label>Caregiving experience (optional)<textarea name="experience" rows="3" placeholder="A sentence or two is fine. Caring for family counts."></textarea></label>
          <label>Resume (optional, PDF or Word, up to 5 MB)<input name="resume" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword"></label>
          <details class="more-fields">
            <summary>Add more now to save time later (optional)</summary>
            <div class="form">
              <label>Street address<input name="address" autocomplete="street-address"></label>
              <label>Preferred office
                <select name="preferredOffice">
                  <option>Either office</option>
                  %s
                </select>
              </label>
              <div class="form-row">
                <label>Do you have reliable transportation?
                  <select name="transportation"><option value="">Select</option><option value="yes">Yes</option><option value="no">No</option></select>
                </label>
                <label>Do you have a valid driver license?
                  <select name="driversLicense"><option value="">Select</option><option value="yes">Yes</option><option value="no">No</option></select>
                </label>
              </div>
              <div class="form-row">
                <label>CPR or first aid
                  <select name="cpr"><option value="">Select</option><option value="yes">Yes</option><option value="in-progress">In progress</option><option value="no">Not yet</option></select>
                </label>
                <label>Can you help someone move safely?
                  <select name="transfers"><option value="">Select</option><option value="yes">Yes</option><option value="discuss">I need to discuss this</option><option value="no">No</option></select>
                </label>
              </div>
              <label>Certifications and licenses<textarea name="certifications" rows="2" placeholder="CNA, CPR, first aid"></textarea></label>
              <div class="form-row">
                <label>Reference name<input name="reference1Name"></label>
                <label>Reference phone<input name="reference1Phone" type="tel"></label>
              </div>
              <label>How you know them<input name="reference1Relation"></label>
              <div class="form-row">
                <label>Second reference name<input name="reference2Name"></label>
                <label>Second reference phone<input name="reference2Phone" type="tel"></label>
              </div>
              <label>How you know them<input name="reference2Relation"></label>
              <label>Why you want to work at Sunshine<textarea name="coverLetter" rows="3"></textarea></label>
            </div>
          </details>
          <label class="check"><input type="checkbox" name="consent" value="yes" required><span>You may contact me, and any references I list, about this application.</span></label>
          <button class="btn btn-primary" type="submit">Submit application</button>
        </form>
      </div>
    </section>
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Careers", "/careers/"), ("Apply", None)]),
        offices,
    )


def blog_index_body():
    url = "/blog/"
    depth = depth_of(url)
    cards = []
    for post in BLOG_POSTS:
        slug = str(post.get("slug") or "")
        cards.append(
            '<article class="card"><div class="card-body"><h3>%s</h3><p>%s</p><a class="more" href="%s">Read article</a></div></article>'
            % (esc(post.get("title") or ""), esc(post.get("excerpt") or ""), href(depth, "/blog/" + slug + "/"))
        )
    empty = "<p>New articles will appear here.</p>" if not cards else ""
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Care notes</p>
        <h1>Practical notes for families.</h1>
        <p class="lede">Short explanations from the Sunshine offices. Nothing here replaces a conversation about your own house.</p>
      </div>
    </header>
    <section class="section"><div class="wrap cards">%s%s</div></section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Articles", None)]),
        "".join(cards),
        empty,
        cta(depth),
    )


def blog_post_body(post):
    slug = str(post.get("slug") or "")
    url = "/blog/" + slug + "/"
    depth = depth_of(url)
    title = str(post.get("title") or "Article")
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Care notes</p>
        <h1>%s</h1>
        <p class="lede">%s</p>
      </div>
    </header>
    <section class="section"><div class="wrap prose">%s<p><a href="%s">All articles</a></p></div></section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Articles", "/blog/"), (title, None)]),
        esc(title),
        esc(post.get("excerpt") or ""),
        rich_text(post.get("body") or ""),
        href(depth, "/blog/"),
        cta(depth),
    )


def privacy_body():
    url = "/privacy/"
    depth = depth_of(url)
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <h1>Privacy</h1>
        <p class="lede">How Sunshine handles the information you send from this website.</p>
      </div>
    </header>
    <section class="section">
      <div class="wrap prose">
        <p>If you call, email, or send a consultation or job request, Sunshine In Home Care LLC uses that information to respond and to arrange care or an application. The details families usually share are a name, phone number, email, town, and a short description of the help needed.</p>
        <p>When you send a consultation request, a referral, or a job application, this site saves what you entered so the office can read it and answer you. That includes a resume if you attach one. The site may also email a copy to the office. Outside companies that host the site and deliver its email process this information for Sunshine.</p>
        <p>The chat assistant is an automated program, not a person. The site saves the messages you type so the office can follow up and improve the answers. Some questions may be sent to an outside AI service to write a reply.</p>
        <p>Do not put full medical records, Social Security numbers, or insurance ID numbers into a form or the chat. Bring those to the in-home visit if they are needed.</p>
        <p>Sunshine does not sell personal information. Public review quotes on this site are short excerpts from reviews people have already published. Lifestyle photographs are stand-ins, not pictures of Sunshine clients or staff.</p>
        <p>To ask a question about your information, email <a href="mailto:%s">%s</a> or call the Grants Pass office at <a href="tel:+15416590862">(541) 659-0862</a>.</p>
      </div>
    </section>
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Privacy", None)]),
        EMAIL,
        EMAIL,
    )


def not_found_body():
    depth = 0
    return """
    <header class="page-hero">
      <div class="wrap">
        <h1>That page is not here.</h1>
        <p class="lede">The link may be old. The care is still a phone call away.</p>
        <div class="btn-row">
          <a class="btn btn-primary" href="%s">Back to the homepage</a>
          <a class="btn btn-ghost" href="%s">Contact</a>
          <button class="btn btn-ghost js-call" type="button">Call Now</button>
        </div>
      </div>
    </header>
    """ % (href(depth, "/"), href(depth, "/contact/"))


def howto_ld():
    steps = [
        ("Call or send the form", "Tell the office who needs help, which town, and how soon care should start."),
        ("Free in-home assessment", "A coordinator visits the home, meets the person, and reviews the daily routine."),
        ("A written plan and a price", "You receive recommended hours and a clear rate, with no obligation to begin."),
        ("Caregiver matching", "A background-checked caregiver is introduced. Care starts when you agree, and the office rematches if needed."),
    ]
    return {
        "@context": "https://schema.org",
        "@type": "HowTo",
        "name": "How to start in-home care with Sunshine In Home Care",
        "description": "Four steps from the first call to a matched caregiver in Grants Pass or Medford.",
        "step": [
            {"@type": "HowToStep", "position": i, "name": name, "text": text}
            for i, (name, text) in enumerate(steps, 1)
        ],
    }


def staff_card(depth, person):
    name = person["name"].strip()
    role = person["role"].strip()
    office = person["office"].strip()
    bio = person["bio"].strip()
    photo = person["photo"].strip()
    initials = person["initials"].strip()
    if photo and name:
        frame = '<img src="%s" width="800" height="1000" alt="%s">' % (
            asset(depth, photo),
            esc("Portrait of " + name),
        )
    elif initials and name:
        frame = '<span class="staff-initials" aria-hidden="true">%s</span>' % esc(initials)
    else:
        frame = "<span>Photo coming soon</span>"
    klass = "staff-card" if name else "staff-card is-placeholder"
    kicker = '<p class="staff-kicker">%s</p>' % esc(office) if office else ""
    return """
    <article class="%s">
      <div class="staff-photo">%s</div>
      <div class="staff-body">
        %s
        <h3>%s</h3>
        <p class="staff-role">%s</p>
        <p>%s</p>
      </div>
    </article>
    """ % (
        klass,
        frame,
        kicker,
        esc(name) if name else "Name coming soon",
        esc(role) if role else "Role coming soon",
        esc(bio) if bio else "Bio coming soon.",
    )


def staff_body():
    url = "/meet-the-staff/"
    depth = depth_of(url)
    cards = "".join(staff_card(depth, person) for person in STAFF if person["name"].strip())
    return """
    <header class="page-hero">
      <div class="wrap">
        %s
        <p class="eyebrow">Grants Pass and Medford</p>
        <h1>Meet the staff.</h1>
        <p class="lede">Sunshine is run by the person who started it. Ranna Krawczyk still owns the company she started in 2017.</p>
      </div>
    </header>
    <section class="section">
      <div class="wrap staff-grid">%s</div>
    </section>
    <section class="section band">
      <div class="wrap prose">
        <h2>The work behind the names</h2>
        <p>Caregivers are background-checked and trained before they work alone in a home. A nurse oversees training in medication support, delegation, and home safety. Office coordinators build the schedule and stay available when a visit needs to move.</p>
        <p>Families who want care should start with a <a href="%s">free in-home consultation</a>. If you want to work with the team, the <a href="%s">careers page</a> is the right door.</p>
      </div>
    </section>
    %s
    """ % (
        crumbs_html(depth, [("Home", "/"), ("Meet the staff", None)]),
        cards,
        href(depth, "/contact/"),
        href(depth, "/careers/"),
        cta(depth),
    )


def pages():
    items = []

    def add(url, title, description, section, body, schemas, preload=None):
        items.append(
            {
                "url": url,
                "title": title,
                "description": description,
                "section": section,
                "body": body,
                "schemas": schemas,
                "preload": preload,
            }
        )

    add(
        "/",
        "Home Care in Grants Pass & Medford | Sunshine In Home Care",
        "Family-owned non-medical home care since 2017. Personal care, dementia support, and 24/7 care in Grants Pass and Medford. Call for a free in-home visit.",
        "home",
        home_body(),
        [organization_ld()],
        "images/hero.jpg",
    )
    add(
        "/services/",
        "In-Home Care Services | Sunshine In Home Care",
        "Personal care, Alzheimer's support, 24/7 care, surgery recovery, companionship, meals, and respite in Grants Pass and Medford.",
        "services",
        services_body(),
        [crumbs_ld([("Home", "/"), ("Services", None)], "/services/")],
    )
    for s in SERVICES:
        url = "/services/" + s["slug"] + "/"
        add(url, s["title"], s["description"], s["slug"], service_body(s), service_schema(s))
    add(
        "/about/",
        "About Sunshine In Home Care | Family-Owned Since 2017",
        "Ranna Krawczyk founded Sunshine In Home Care LLC in 2017. Meet the family-owned team behind care in Grants Pass and Medford.",
        "about",
        about_body(),
        [crumbs_ld([("Home", "/"), ("About", None)], "/about/")],
    )
    add(
        "/meet-the-staff/",
        "Meet the Staff | Sunshine In Home Care",
        "Meet the people at Sunshine In Home Care in Grants Pass and Medford, family-owned since 2017.",
        "team",
        staff_body(),
        [crumbs_ld([("Home", "/"), ("Meet the staff", None)], "/meet-the-staff/")],
    )
    add(
        "/how-we-work/",
        "Free In-Home Consultation | How Sunshine Care Works",
        "Call, meet at home for free, get a written care plan and price, then meet a matched caregiver. The Sunshine process in Southern Oregon.",
        "process",
        process_body(),
        [crumbs_ld([("Home", "/"), ("How we work", None)], "/how-we-work/"), howto_ld()],
    )
    add(
        "/testimonials/",
        "Reviews & Testimonials | Sunshine In Home Care",
        "Families describe Sunshine as flexible, easy to reach, and steady through hard weeks. Read public review themes from Southern Oregon.",
        "reviews",
        reviews_body(),
        [crumbs_ld([("Home", "/"), ("Reviews", None)], "/testimonials/")],
    )
    add(
        "/locations/",
        "Home Care Offices in Southern Oregon | Sunshine",
        "Sunshine In Home Care offices in Grants Pass and Medford. Phone numbers, addresses, and the towns each office serves.",
        "locations",
        locations_body(),
        [crumbs_ld([("Home", "/"), ("Locations", None)], "/locations/")],
    )
    for o in OFFICES:
        url = "/locations/" + o["slug"] + "/"
        add(
            url,
            "Home Care in %s, OR | Sunshine In Home Care" % o["city"],
            "Non-medical home care from the Sunshine %s office, %s, %s, OR %s. Call %s for a free in-home consultation."
            % (o["city"], o["street"], o["city"], o["zip"], o["phone"]),
            o["slug"],
            location_body(o),
            [
                crumbs_ld([("Home", "/"), ("Locations", "/locations/"), (o["city"], None)], url),
                {"@context": "https://schema.org", **local_business(o)},
            ],
        )
    add(
        "/contact/",
        "Schedule a Free In-Home Consultation | Sunshine",
        "Call Sunshine In Home Care in Grants Pass or Medford, or request a free in-home consultation. No obligation.",
        "contact",
        contact_body(),
        [crumbs_ld([("Home", "/"), ("Contact", None)], "/contact/")],
    )
    add(
        "/faq/",
        "Home Care FAQ | Cost, Hours & Service Area",
        "Answers on home care cost, minimum hours, payment, caregiver matching, and non-medical scope in Grants Pass and Medford.",
        "faq",
        faq_body(),
        [
            crumbs_ld([("Home", "/"), ("FAQ", None)], "/faq/"),
            {
                "@context": "https://schema.org",
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": q,
                        "acceptedAnswer": {"@type": "Answer", "text": a},
                    }
                    for q, a in faq_pairs()
                ],
            },
        ],
    )
    add(
        "/careers/",
        "Caregiver Jobs in Grants Pass & Medford, OR | Sunshine",
        "Caregiver jobs in Grants Pass and Medford with family-owned Sunshine In Home Care. Training included. Apply in a few minutes, no resume needed.",
        "careers",
        careers_body(),
        [crumbs_ld([("Home", "/"), ("Careers", None)], "/careers/")],
    )
    if feature("careers"):
        add(
            "/careers/apply/",
            "Apply for Caregiver Work | Sunshine In Home Care",
            "Apply to work as a caregiver with family-owned Sunshine In Home Care in Grants Pass and Medford.",
            "careers",
            application_body(),
            [crumbs_ld([("Home", "/"), ("Careers", "/careers/"), ("Apply", None)], "/careers/apply/")],
        )
    if feature("blog"):
        add(
            "/blog/",
            "Care Notes for Families | Sunshine In Home Care",
            "Short articles from Sunshine In Home Care about starting home care in Grants Pass and Medford.",
            "blog",
            blog_index_body(),
            [crumbs_ld([("Home", "/"), ("Articles", None)], "/blog/")],
        )
        for post in BLOG_POSTS:
            slug = str(post.get("slug") or "")
            if not re.fullmatch(r"[a-z0-9-]+", slug):
                continue
            post_url = "/blog/" + slug + "/"
            add(
                post_url,
                "%s | Sunshine In Home Care" % str(post.get("title") or "Article")[:42],
                str(post.get("excerpt") or "A note from Sunshine In Home Care.")[:160],
                "blog",
                blog_post_body(post),
                [crumbs_ld([("Home", "/"), ("Articles", "/blog/"), (str(post.get("title") or "Article"), None)], post_url)],
            )
    add(
        "/privacy/",
        "Privacy | Sunshine In Home Care",
        "How Sunshine In Home Care LLC uses information you send by phone, email, or the consultation form.",
        "privacy",
        privacy_body(),
        [crumbs_ld([("Home", "/"), ("Privacy", None)], "/privacy/")],
    )
    return items


def write_sitemap(urls):
    body = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url in urls:
        body.append("  <url><loc>%s</loc></url>" % (BASE + url))
    body.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(body) + "\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n" % BASE,
        encoding="utf-8",
    )


def check(html_text, path):
    errors = []
    if html_text.count("<h1") != 1:
        errors.append("%s has %s h1 tags" % (path, html_text.count("<h1")))
    if "<title>" not in html_text or 'name="description"' not in html_text:
        errors.append("%s missing title or description" % path)
    for match in re.findall(r'(?:href|src)="([^"]+)"', html_text):
        if match.startswith(("http://", "https://", "mailto:", "tel:", "#")):
            continue
        target = (path.parent / match.split("#")[0].split("?")[0]).resolve()
        if not target.exists():
            errors.append("%s -> missing %s" % (path.relative_to(ROOT), match))
    return errors


def main():
    all_pages = pages()
    errors = []
    for page in all_pages:
        path = out_path(page["url"])
        path.parent.mkdir(parents=True, exist_ok=True)
        html_text = shell(page, page["body"], page["schemas"])
        path.write_text(html_text, encoding="utf-8")
        title = page["title"]
        if len(title) > 70:
            print("TITLE %s (%s) %s" % (len(title), page["url"], title))
        if len(page["description"]) > 170:
            print("DESC %s (%s)" % (len(page["description"]), page["url"]))
    not_found = shell(
        {
            "url": "/404.html",
            "title": "Page not found | Sunshine In Home Care",
            "description": "This page is missing. Call Sunshine In Home Care or return to the homepage.",
            "section": "",
            "preload": None,
            "depth": 0,
        },
        not_found_body(),
        [],
    )
    (ROOT / "404.html").write_text(not_found, encoding="utf-8")

    skip = {".next", "node_modules", ".git"}
    for path in list(ROOT.rglob("*.html")):
        if any(part in skip for part in path.parts):
            continue
        errors.extend(check(path.read_text(encoding="utf-8"), path))
    urls = [p["url"] if p["url"] != "/" else "/" for p in all_pages]
    write_sitemap([u if u != "/" else "/" for u in urls])
    if errors:
        print("\n".join(errors))
        raise SystemExit(1)
    print("Wrote %s pages" % (len(all_pages) + 1))


def normalize_url(raw):
    if not raw or raw == "/":
        return "/"
    text = raw.split("?")[0].split("#")[0]
    if not text.startswith("/"):
        text = "/" + text
    if text != "/" and not text.endswith("/"):
        text += "/"
    return text


def render_page(url):
    url = normalize_url(url)
    if url == "/404.html":
        page = {
            "url": "/404.html",
            "title": "Page not found | Sunshine In Home Care",
            "description": "This page is missing. Call Sunshine In Home Care or return to the homepage.",
            "section": "",
            "preload": None,
            "depth": 0,
        }
        return shell(page, not_found_body(), []), 404
    for page in pages():
        if page["url"] == url:
            return shell(page, page["body"], page["schemas"]), 200
    page = {
        "url": "/404.html",
        "title": "Page not found | Sunshine In Home Care",
        "description": "This page is missing. Call Sunshine In Home Care or return to the homepage.",
        "section": "",
        "preload": None,
        "depth": 0,
    }
    return shell(page, not_found_body(), []), 404


def cli():
    if len(sys.argv) > 1 and sys.argv[1] == "--render":
        if len(sys.argv) < 3:
            print("usage: build_site.py --render /path/", file=sys.stderr)
            raise SystemExit(2)
        apply_content(json.load(sys.stdin))
        html, _status = render_page(sys.argv[2])
        sys.stdout.write(html)
        raise SystemExit(0)
    load_content_file()
    main()


if __name__ == "__main__":
    cli()
