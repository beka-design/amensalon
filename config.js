/* =========================================================================
   AMEN — SITE CONFIG
   Everything a non-developer would ever need to change lives in this file:
   Firebase connection, approved staff emails, services, gallery seed
   photos/videos, testimonials, and contact details.
   No prices are stored for the Foot Massage & Spa menu — that's intentional.
   ========================================================================= */

// ---------------------------------------------------------------------
// FIREBASE — used by both dashboard.html (staff login + posting) and
// this site (to display what staff post, live, to every visitor).
//
// Setup:
//   1. Go to console.firebase.google.com and create a free project.
//   2. Build → Authentication → Sign-in method → enable Google and
//      Email/Password.
//   3. Build → Firestore Database → Create database (start in
//      "production mode" — the security rules below handle access).
//   4. Project settings → General → "Your apps" → add a Web app →
//      copy the config object into FIREBASE_CONFIG below.
//   5. In Firestore, go to the Rules tab and paste:
//
//        rules_version = '2';
//        service cloud.firestore {
//          match /databases/{database}/documents {
//            match /gallery/{itemId} {
//              allow read: if true;
//              allow write: if request.auth != null &&
//                request.auth.token.email in [
//                  "lilly@example.com"
//                ];
//            }
//          }
//        }
//
//      Keep that email list identical to ADMIN_EMAILS below — one
//      controls who can log into the dashboard, the other controls who
//      Firestore will actually accept uploads from. Both need updating
//      any time staff changes.
//
// These values are safe to expose in a browser; access is controlled by
// the rules above and by ADMIN_EMAILS, not by hiding this config.
// ---------------------------------------------------------------------
// FIREBASE_CONFIG and ADMIN_EMAILS are loaded from env.js.
// We provide fallbacks here so the site doesn't crash if env.js is missing.
if (typeof FIREBASE_CONFIG === 'undefined') {
  var FIREBASE_CONFIG = { apiKey: "" };
}
const firebaseConfig = FIREBASE_CONFIG;

// Only these email addresses may log into the dashboard and post.
if (typeof ADMIN_EMAILS === 'undefined') {
  var ADMIN_EMAILS = [];
}

const AMEN_CONFIG = {

  whatsappNumber: "251911109957", // no + or spaces, country code first

  hours: { open: 8, close: 20 }, // 24h, Addis Ababa local time (EAT / UTC+3)
  timeZone: "Africa/Nairobi",    // Addis Ababa shares the EAT offset with Nairobi

  // ---------------------------------------------------------------------
  // HAIRCUT & GROOMING — booking cards (durations shown, no prices here
  // since these are the same services already priced in the Service Ledger
  // section above; the price list stays as the single source of truth).
  // ---------------------------------------------------------------------
  haircutServices: [
    {
      id: "signature-fade",
      name: "The Signature Fade",
      duration: "45 min",
      description: "Precision skin fade tailored to your face shape and hair texture. Clean lines, seamless blend."
    },
    {
      id: "beard-sculpture",
      name: "Beard Sculpture",
      duration: "30 min",
      description: "Hot towel prep, straight razor lineup, and sculpted detail work for a distinguished profile."
    },
    {
      id: "full-transform",
      name: "The Full Transform",
      duration: "75 min",
      description: "Complete haircut and beard service with hot towel, massage, and premium finishing products."
    },
    {
      id: "classic-cut",
      name: "Classic Cut",
      duration: "40 min",
      description: "Traditional scissors cut and styling for a timeless, refined look. Includes wash and blow dry."
    },
    {
      id: "edge-lineup",
      name: "Edge & Lineup",
      duration: "20 min",
      description: "Sharp razor-edge cleanup and lineup. Perfect between visits to maintain that fresh look."
    },
    {
      id: "kids-cut",
      name: "Kids Cut",
      duration: "30 min",
      description: "Patient, gentle haircuts for young gentlemen. Every style welcome, from classic to modern."
    }
  ],

  // ---------------------------------------------------------------------
  // FOOT MASSAGE & SPA — placeholder menu using general, market-standard
  // spa terminology (no official service list was provided). Swap the
  // "name" and "description" fields for AMEN's real offerings any time —
  // no other file needs to change. No prices, by request.
  // ---------------------------------------------------------------------
  massageServices: [
    {
      id: "classic-reflexology",
      name: "Classic Reflexology",
      duration: "30 min",
      description: "Pressure-point foot massage rooted in reflexology, easing tension and improving circulation."
    },
    {
      id: "deep-tissue-foot",
      name: "Deep Tissue Foot Massage",
      duration: "45 min",
      description: "Firm, targeted pressure through the soles and calves to release deep muscle tension."
    },
    {
      id: "aromatherapy-soak",
      name: "Aromatherapy Foot Soak & Massage",
      duration: "45 min",
      description: "A warm herbal soak followed by a relaxing massage with aromatic essential oils."
    },
    {
      id: "hot-stone-therapy",
      name: "Hot Stone Foot Therapy",
      duration: "40 min",
      description: "Heated stones paired with massage strokes to melt away stiffness after a long day."
    },
    {
      id: "express-refresh",
      name: "Express Foot Refresh",
      duration: "20 min",
      description: "A quick, revitalizing massage — perfect for fitting relaxation between errands."
    },
    {
      id: "swedish-leg-foot",
      name: "Swedish Full Leg & Foot Massage",
      duration: "60 min",
      description: "Long, flowing strokes from calf to sole for complete lower-leg relaxation."
    }
  ],

  // ---------------------------------------------------------------------
  // GALLERY — seed/default portfolio items that always show. Anything
  // posted from the Dashboard (dashboard.html) is stored in Firestore and
  // appears alongside these automatically, live, for every visitor — no
  // editing this file required for day-to-day posting.
  // type: "image" or "video". For video, src should be a .mp4 URL/path.
  // ---------------------------------------------------------------------
  gallery: [
    { type: "image", src: "images/gallery-1.jpg", caption: "Fresh tools, ready for the next chair." },
    { type: "image", src: "images/gallery-2.jpg", caption: "Detail work on a precision skin fade." },
    { type: "image", src: "images/gallery-3.png", caption: "Hot towel beard lineup in progress." },
    { type: "image", src: "images/gallery-4.png", caption: "Finishing touches on a classic taper." },
    { type: "image", src: "images/gallery-5.png", caption: "High top fade with beard line-up." },
    { type: "image", src: "images/gallery-6.png", caption: "Modern undercut with clean finish." },
    { type: "image", src: "images/gallery-7.png", caption: "Side part with a low taper fade, keep the top long and combed over." },
    { type: "image", src: "images/gallery-8.jpg", caption: "Classic Side Part with Low Taper Fade." }
  ],

  // ---------------------------------------------------------------------
  // TESTIMONIALS
  // ---------------------------------------------------------------------
  testimonials: [
    {
      quote: "EXCELLENT will be a small word to be precise as a customer for almost eight years now. Highly talented staff serve customers with passion. Every team member under its leader, Lilly, is highly motivated and dedicated.",
      name: "Ajay Prasher",
      meta: "Regular Client · 4 months ago"
    },
    {
      quote: "I'm an Asian guy and was a bit worried if there was any place to get a haircut in Addis. After all, Amen Professional Men's Salon was the right choice for me! They speak English, understand my request well, and cut my hair way more nicely than I expected.",
      name: "Ryo Matsumoto",
      meta: "From Japan · 1 year ago",
      photo: "images/testimonial-ryo.jpg"
    },
    {
      quote: "Very professional as the name suggests. The service I received was excellent for the price, despite being located in a hidden place. Highly recommended.",
      name: "Takumi Tezuka",
      meta: "From Japan · 3 months ago"
    }
  ],

  ratingSummary: { average: "4.8", count: 21 }
};