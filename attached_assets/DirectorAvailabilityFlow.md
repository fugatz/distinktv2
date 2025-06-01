
# Director Availability Flow – Distinkt.co

**Last Updated:** 2025-06-01  
**Owner:** Platform AI Integration Team  
**Purpose:** Describe the flow of director state transitions from AI Matching to Client Shortlist, including expert curation and availability check phases.

---

## 🧠 1. AI Matching Phase

- **Trigger:** Admin clicks “Run AI Matches” on a project brief.
- **Action:** AI analyzes the brief against the director database using tags, profiles, past work, and preferences.
- **Output:** List of **AI-Matched Directors** stored as a temporary list.

---

## 🧑‍⚖️ 2. Expert Curation Phase

- **Before Availability Check:** Admin may **manually add or remove** directors from the AI-Matched list.
- **Tools:** Filter, view portfolios, add internal tags/notes.
- **Result:** Curated list of directors (can be expanded to other roles like photographer/editor).

---

## 📩 3. Availability Check Phase

- **Action:** Admin clicks **“Add to Availability Check”** on selected directors.
- **Label Update:** The old label “Current Shortlist” is now renamed to **“Availability Check”**.
- **New State:** Directors on this list are pending availability confirmation.
- **Upcoming Roles Support:** Ensure that role type (`"director"`, `"editor"`, `"photographer"`) is passed with the check.

---

## 📆 4. Calendar Conflict Check

- Before sending availability messages:
  - System cross-checks each user's calendar (blocked dates).
  - Only sends checks to those not marked as unavailable.

---

## ✉️ 5. Messaging and Response

- **Action:** Admin triggers “Send Availability Check”.
- **Message Sent:** Each creative receives a project overview with a CTA to confirm interest and availability.
- **Response:** Users respond via app/email (status: `available`, `unavailable`, `no response`).

---

## ⏳ 6. Client Shortlist Trigger

- Once:
  - All recipients have responded **OR**
  - A set duration has passed (e.g., 48–72 hours),
- **Then:** Admin can generate a **Client-Facing Shortlist** based on those who are available.
- Client can proceed to create the **Final Shortlist** from that group.

---

## 🔄 Future Enhancements

- Dynamic time windows for availability responses
- Availability nudges/reminders
- Per-role matching refinement (photographer, editor)
- Role-specific availability logic (e.g. part-time vs full-day booking)
