# Refactoring AI Brief Extraction Route

This document describes how to refactor the massive `/api/ai/extract-brief` route from `registerRoutes.ts` into a dedicated controller. It also provides integration steps and implementation instructions for Replit or any other Node/Express environment.

---

## ✅ What Changed

### In `registerRoutes.ts`
- Replaced a large inline `app.post("/api/ai/extract-brief", ...)` route handler with a reference to a new controller.
- Added an import:

```ts
import { extractBrief } from "./controllers/briefExtractionController";
```

- Registered the endpoint:

```ts
app.post("/api/ai/extract-brief", upload.array("file", 5), extractBrief);
```

---

## 📄 New File: `controllers/briefExtractionController.ts`

```ts
import { Request, Response } from "express";
import { sendError } from "../utils/responseUtils";
import { generateBenchmarkData } from "../services/benchmarkService";
import { performBudgetScopeAnalysis } from "../services/scopeAnalysisService";
import { processBriefWithAI } from "../services/openai-brief-processor";

export async function extractBrief(req: Request, res: Response) {
  const requestStartTime = Date.now();
  try {
    const { text, url, uploadMethod } = req.body;
    const files = req.files as Express.Multer.File[];

    let contentToProcess = text;

    if (!contentToProcess && files?.length > 0) {
      const { extractTextFromFiles } = await import("../utils/documentParser");
      contentToProcess = await extractTextFromFiles(files);
    } else if (url && uploadMethod === "url") {
      contentToProcess = `Document URL: ${url}`;
    }

    if (!contentToProcess?.trim()) {
      return sendError(res, 400, "Text content or URL is required");
    }

    const extractedData = await processBriefWithAI(contentToProcess);
    extractedData.benchmarkData = await generateBenchmarkData(extractedData);

    const scopeAnalysis = performBudgetScopeAnalysis(extractedData);
    if (scopeAnalysis.suggestions.length > 0) {
      extractedData.metadata = extractedData.metadata || {};
      extractedData.metadata.suggestions = [
        ...(extractedData.metadata.suggestions || []),
        ...scopeAnalysis.suggestions,
      ];
    }

    const processingTimeMs = Date.now() - requestStartTime;
    const fieldsExtracted = Object.keys(extractedData.fields || {}).filter(
      (key) => extractedData.fields[key]?.value
    ).length;

    console.log("AI Extraction Performance:", {
      processingTimeMs,
      fieldsExtracted,
    });

    res.json(extractedData);
  } catch (error) {
    console.error("AI extraction error:", error);
    sendError(res, 500, "Failed to process brief with AI");
  }
}
```

---

## 🧩 Supporting Dependencies (Stub Files)

### `utils/responseUtils.ts`
```ts
export function sendError(res: any, status: number, message: string) {
  return res.status(status).json({ error: message });
}
```

### `utils/documentParser.ts`
```ts
export async function extractTextFromFiles(files: Express.Multer.File[]) {
  // Stubbed for now. Use PDF/Word/Plaintext extract logic here
  return "[Document text extracted from uploaded files]";
}
```

### `services/openai-brief-processor.ts`
```ts
export async function processBriefWithAI(content: string) {
  // Make OpenAI API call here
  return {
    fields: {},
    metadata: {},
    mapped_tags: [],
    raw_tag_insights: []
  };
}
```

### `services/benchmarkService.ts`
```ts
export async function generateBenchmarkData(_extractedData: any) {
  return {
    budgetBenchmark: { average: 50000, median: 45000, range: { min: 20000, max: 100000 } },
    timelineBenchmark: { average: "6-8 weeks", typical: "7 weeks" },
    industryComparison: { position: "median", note: "Estimation" },
    valueOptimizations: []
  };
}
```

### `services/scopeAnalysisService.ts`
```ts
export function performBudgetScopeAnalysis(_extractedData: any) {
  return { suggestions: [] };
}
```

---

## 🧪 Testing Checklist

- [ ] POST to `/api/ai/extract-brief` with a `text` or `file` payload.
- [ ] Check AI response JSON matches expected schema.
- [ ] Confirm `metadata.suggestions` is returned.
- [ ] Watch logs for: `AI Extraction Performance: { ... }`

---

## 🔍 Summary

This refactor isolates the brief extraction logic:
- Easier to maintain and test
- Reduces route file bloat
- Future extensibility (e.g., test OpenAI vs Anthropic vs Gemini models)

Let me know if you'd like the utility files fleshed out next or want to implement unit tests for this controller.
