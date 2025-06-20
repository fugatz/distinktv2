
# BoldSign API – Multi-Signer Embedded and Email Flow from Template

This task creates and sends a document using a BoldSign template with multiple signers — one embedded (user) and one remote (admin) — using the correct two-step API flow.

---

## 🔐 Prerequisites

- A valid **BoldSign API Key** (Live environment)
- A BoldSign **template ID** with defined roles (e.g., `Creator`, `Agency`)
- Target user variables: name and email (from new account sign-up)
- Admin email: `admin@distinkt.co`

---

## ✅ Step 1: Create Document from Template

**Endpoint:**

```
POST https://api.boldsign.com/v1/template/createdocument
```

**Headers:**

```http
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json
```

**Payload (Dynamic variables):**

```json
{
  "templateId": "TEMPLATE_ID_HERE",
  "title": "Creator Agreement",
  "signers": [
    {
      "role": "Creator",
      "name": "{{userName}}",
      "emailAddress": "{{userEmail}}"
    },
    {
      "role": "Agency",
      "name": "Distinkt Admin",
      "emailAddress": "admin@distinkt.co"
    }
  ]
}
```

**Expected Response:**

```json
{
  "documentId": "returned-id"
}
```

---

## ✅ Step 2: Send Document (Embedded for User, Email for Admin)

**Endpoint:**

```
POST https://api.boldsign.com/v1/document/send
```

**Payload:**

```json
{
  "documentId": "returned-id",
  "signers": [
    {
      "emailAddress": "{{userEmail}}",
      "signerType": "Embedded",
      "redirectUrl": "https://example.com/thank-you"
    },
    {
      "emailAddress": "admin@distinkt.co",
      "signerType": "Remote"
    }
  ],
  "isEmbeddedSigning": true,
  "sendViewOption": "Send"
}
```

**Expected Response:**

```json
{
  "signingLinks": [
    {
      "signerEmail": "{{userEmail}}",
      "signingUrl": "https://boldsign.com/embed/sign/..."
    }
  ]
}
```

---

## 🧠 Notes

- `{{userEmail}}` and `{{userName}}` should be replaced with data from the new account sign-up process
- The remote signer (admin) receives the document via email
- The embedded signer (user) gets a signing link to embed in your app or redirect

---

## ✅ Final Result

- Document is created from template
- Creator signs in your UI (embedded)
- Admin receives a signature request via email

✅ A reliable, trackable signing flow for onboarding new users
