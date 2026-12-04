export const FAQ_TOPICS = [
  "Searching",
  "Reading a report",
  "Paying",
  "Privacy and corrections",
  "About the demo",
] as const;

export interface FaqItem {
  q: string;
  a: string;
  /** Group on /faq. */
  topic: (typeof FAQ_TOPICS)[number];
}

/**
 * Questions shared by the homepage (first five) and /faq. Answers describe what AutoTrace does
 * today; keep them in step with the report and pricing behaviour.
 */
export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    topic: "Searching",
    q: "Where do I find the chassis number?",
    a: "Japanese-market cars carry a chassis number such as NZE161-7012345. You will find it on the logbook, on the auction sheet or export certificate, on a plate in the engine bay, and stamped into the body — often under the passenger seat or on the firewall. Check that the number on the car matches the paperwork before you search.",
  },
  {
    topic: "Searching",
    q: "What is the difference between a VIN and a chassis number?",
    a: "A VIN is a 17-character code used by vehicles built for markets such as the UK, Europe and North America. Cars built for the Japanese domestic market use a shorter chassis number instead: a model code, a dash and a serial number. AutoTrace accepts either; enter whichever your vehicle has.",
  },
  {
    topic: "Reading a report",
    q: 'What does "no records" mean?',
    a: "It means none of the connected sources returned a record for that part of the vehicle's history. Missing records do not prove that an event never occurred: an accident may never have been reported, or the source that holds it may not be connected yet. Every report lists which sources were checked and which could not be reached.",
  },
  {
    topic: "Reading a report",
    q: "How is the risk level decided?",
    a: "Each report is classified as Low, Medium or High risk, or Insufficient data, using documented rules applied to the records found — for example a later odometer reading lower than an earlier one, or recorded structural damage. Every finding links to the records behind it. Low risk means no concerning records were found in connected sources; it is not a guarantee of condition, so always have the vehicle physically inspected.",
  },
  {
    topic: "Paying",
    q: "Do I pay if no records are found?",
    a: "No. Searching and the preview are free, and the preview shows how many records exist in each section before you pay. You pay only when records are found and you choose to unlock the full report. In this demo, nothing is ever charged.",
  },
  {
    topic: "Privacy and corrections",
    q: "How do you protect personal data and previous owners' privacy?",
    a: "We handle personal data under Kenya's Data Protection Act, 2019. Reports show ownership changes as counts and dates only — previous owners' names, contacts and ID numbers are never shown. Under that Act you have rights over personal data about you, including access and correction. Contact us to make a request.",
  },
  {
    topic: "Privacy and corrections",
    q: "A record about my vehicle looks wrong. How do I get it corrected?",
    a: 'Use the contact form and choose "Data correction". Include the report ID, the record you believe is wrong and any documents that support the correction. We review the record with its source. If it changes, a new report is issued and the older report shows that a newer one exists.',
  },
  {
    topic: "Reading a report",
    q: "How can I check that a printed report is genuine?",
    a: "Every printed or PDF report carries a QR code and a report ID. Scan the code with a phone camera to open the report's verification page, which shows the vehicle, when the report was generated and whether it is still valid. If the details on the page do not match the paper in front of you, do not rely on that copy.",
  },
  {
    topic: "About the demo",
    q: "Is the data on this site real?",
    a: 'Not yet. This is a demonstration: every vehicle, record, provider and document you see is fictional, and demo sources are named with a "DEMO" prefix. Try NZE161-7012345, ZRE142-1234567 or ZZZDEM12345678901 to see how different reports look.',
  },
];
