
# 🧠 AI Instructions for Budget Extraction (Aligned with PRD v2.3)

## 🎯 Objective

Ensure the AI reliably extracts budget information from creative briefs in a flexible, generalizable way, accounting for confirmed, aspirational, or range-based budgets. The output must follow the schema used in the PRD v2.3.

---

## 📥 Target Field in Output

```json
"budget": {
  "min": 0,
  "max": 0,
  "confidence": "high|medium|low",
  "confidenceScore": 0.0–1.0,
  "confirmed": true|false,
  "notes": "dynamic, text-derived explanation"
}
```

---

## 🔧 Instructions for AI

Please extract budget information from the provided text and populate all fields as follows:

### ✅ 1. `min` and `max`
- Set `min` to the lowest explicitly stated amount
- Set `max` to the highest possible amount mentioned
- If only one value is mentioned, use it for both

### ✅ 2. `confirmed`
- Set to `true` if the brief clearly states the budget is approved, final, or confirmed
- Set to `false` if:
  - The brief contains terms like “pushing for more”, “trying to get”, “aspirational”, “not finalized”, “still in discussion”

### ✅ 3. `notes`
- Generate a dynamic, natural-language explanation of the budget situation
- Describe whether the budget is fixed, flexible, or still under negotiation
- If two budgets are mentioned (e.g. base and stretch), explain their roles

> 🔁 This explanation must be written based on the text of the brief — do not use hardcoded examples

Example input:
> “We’re working with $400K but hoping to get $600–650K approved to afford a top-tier director.”

Example output:
```json
{
  "min": 400000,
  "max": 650000,
  "confidence": "medium",
  "confidenceScore": 0.82,
  "confirmed": false,
  "notes": "The base budget is $400K, but the team is pursuing additional funds up to $650K to enable marquee director options. Budget has not been confirmed."
}
```

### 🧪 Additional Guidance

- If a currency is mentioned (USD, EUR, GBP), retain the amount in number format and assume USD unless specified
- If the budget is described qualitatively (e.g. “tight”, “premium”, “small”), reflect that in `notes` but leave `min`/`max` as `0`

---

## ✅ Output Must Conform to PRD Schema

This budget structure feeds directly into the `project_documents.ai_extracted_data.budget` field and is used for:
- Client-side brief review
- Director availability filtering
- Cost benchmarking
