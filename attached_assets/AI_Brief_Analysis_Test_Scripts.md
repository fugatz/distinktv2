
# ✅ Test Script Suite: AI Brief Analysis (Phases 1–4)

This suite outlines a progression of test scripts for the AI brief analysis rollout, aligned to the PRD’s four-phase delivery plan. Each phase includes progressively more complex test cases for easier bug isolation and escalation.

---

## 🔹 Phase 1: MVP – File Upload + AI Parsing

**Objective:** Validate base upload flow, AI field extraction, and basic error handling.

### 🧪 Test Case 1.1 – Basic PDF Extraction
- Upload: 1-page PDF with clear text
- Expected: 5+ fields extracted with `confidence = high`
- Assert: `ai_extracted_data` populated, `processing_status = completed`

### 🧪 Test Case 1.2 – Word Doc with Minimal Content
- Upload: 3-line .docx file
- Expected: warning for missing fields
- Assert: `missingFields` contains 3+ keys, `extractionQuality < 70`

### 🧪 Test Case 1.3 – Non-Parseable File (Image Only)
- Upload: scanned PDF with no embedded text
- Expected: system fallback message
- Assert: message = “Image-only file detected. Try OCR or manual entry.”

---

## 🔹 Phase 2: Enhanced UI + Image & Slide Support

**Objective:** Ensure visual parsing, image handling, and link-based inputs work correctly.

### 🧪 Test Case 2.1 – Google Slides Link
- Paste: View-only link to 5-slide Google Slides
- Expected: Document mode = `image-heavy`, confidence = low on text fields
- Assert: fallback suggestion shown

### 🧪 Test Case 2.2 – PDF with Embedded Images
- Upload: 4-page PDF with images, headers, bullets
- Expected: images extracted, captions inferred, 80% field coverage
- Assert: `images[].relevance` scored, display preview working

### 🧪 Test Case 2.3 – Mixed Upload + Paste Workflow
- Action: Upload PDF → paste additional text
- Expected: merged data extraction without field collision
- Assert: `source_trace` metadata reflects both sources

---

## 🔹 Phase 3: Intelligence – Benchmarking + Bundle Insights

**Objective:** Test budget matching, recommendation triggers, and insight generation.

### 🧪 Test Case 3.1 – Budget Too Low for Scope
- Input: Project with $5K budget, 3 locations, 5 deliverables
- Expected: system flags mismatch, suggests $15K range
- Assert: `suggestions[].type = scope_warning`

### 🧪 Test Case 3.2 – Benchmark Comparison Match
- Input: Brief aligned with a known historical project
- Expected: similarity_score > 0.85, comparison insights shown
- Assert: `benchmark_data` includes industry, deliverables

### 🧪 Test Case 3.3 – Bundle Recommendation Trigger
- Input: Brief includes only a director
- Expected: "Add photography/editor" prompt shown
- Assert: `recommendations[].type = bundle_addition`

---

## 🔹 Phase 4: Scale – Performance, Caching, Multilang

**Objective:** Validate robustness under load, cache reuse, and multilingual input.

### 🧪 Test Case 4.1 – Concurrent Uploads
- Upload: 10 different briefs in parallel
- Expected: All processed within 5s each
- Assert: total time under 60s, no failures logged

### 🧪 Test Case 4.2 – Duplicate Upload Reuse
- Upload: same doc twice in same session
- Expected: reuse cache or fingerprint
- Assert: second request time < 1s, log deduplication success

### 🧪 Test Case 4.3 – French Marketing Brief
- Upload: PDF in French with marketing terms
- Expected: core fields still extracted, timeline parsed
- Assert: translation fallback used, confidenceScore reduced but > 0.5

---

## 🧪 Reporting & Logging Expectations
- Log `processing_status` for each step (uploaded → parsed → benchmarked → ready)
- Track `extraction_time_ms` in analytics
- Capture user overrides in `user_modifications`
- Ensure full traceability from `file_upload → final_fields[]`
