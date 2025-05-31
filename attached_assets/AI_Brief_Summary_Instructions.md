
# 🧠 AI Prompt Instruction for Brief Summary Generation

## 🎯 Objective

Ensure GPT reliably generates a high-quality creative summary from uploaded brief text and stores it in the correct database field.

---

## 📥 Database Integration

### Field:
```ts
brief: text("brief")
```

### Description:
This field stores the main brief content for projects. It's a `text` field that should contain a concise summary or overview of the creative brief—specifically crafted for creative professionals to understand the campaign’s core concept, tone, and hook at a glance.

---

## 📌 What the AI Should Do

- Generate a polished 2–3 sentence summary of the brief
- Include:
  1. The core campaign concept or idea
  2. Tone and stylistic guidance (e.g., “cinematic,” “satirical”)
  3. Product or branding hook (e.g., “2.5-hour slow-cooked treats”)

---

## ✅ AI Prompt Instruction (User Message or System Prompt)

```
From the provided brief text, extract structured fields and generate a polished creative summary. Include a field called `briefSummary` that is 2–3 sentences long and includes: (1) the main creative idea, (2) tone/style cues, and (3) any product/brand hook worth highlighting. This summary should be natural, polished, and suitable for a creative project overview—not copied directly from the text.
```

---

## ✍️ Example Output

```json
{
  "briefSummary": "A social-first, cinematic campaign for Pup-Peroni that satirizes influencer culture through the lens of stylish dogs dining in a trendy restaurant. 'Treat the Best to the Best' highlights the product’s 2.5-hour slow-cooked quality while leaning into irony, humor, and elevated production."
}
```

---

## 🔁 Schema Suggestion

```ts
briefSummary: { value: string; confidence: string; source: 'generated' }
```

Or insert the string directly into the existing:
```ts
brief: text("brief")
```

---

## 🧪 Bonus: Few-Shot Prompt Pattern (Optional)

### Example Input:
```
Dogs dine like influencers in a fancy restaurant. The campaign pokes fun at foodie culture while highlighting slow-cooked dog treats.
```

### Example Summary:
```
A social-first, cinematic campaign that satirizes influencer culture through stylish dogs dining in a trendy restaurant. The brand’s slow-cooked beef treats are elevated through humor and craft.
```

Repeat 2–3 times in the prompt for improved consistency.

---

## ✅ Summary

- Use `briefSummary` to populate `brief` field in DB
- Summary must be polished, not just extracted
- Should function as the “elevator pitch” for a project
