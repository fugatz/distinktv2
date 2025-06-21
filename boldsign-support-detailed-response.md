# BoldSign Support Request - Template/Embedded Signing Implementation

## Current Implementation Status

We are attempting to integrate BoldSign embedded signing into our talent registration workflow. The system should automatically send talent agreements when creators register on our platform.

## Issue Summary

When attempting to use the `/v1/template/send` endpoint with template ID `39f1c84f-999e-4bd4-978c-33b0d0e5e9aa`, we receive validation errors indicating the template ID is invalid, even though this ID appears in our template list response.

## Code Implementation

### 1. Template List API Call

**File Path:** `server/services/boldsign-http.ts`

```javascript
// BoldSign Template List API Call
const listTemplatesResponse = await axios.get('https://api.boldsign.com/v1/template/list', {
  headers: {
    'X-API-KEY': process.env.BOLDSIGN_API_KEY,
    'Accept': 'application/json'
  }
});
```

**Full curl command used for testing:**
```bash
curl -X GET "https://api.boldsign.com/v1/template/list" \
  -H "X-API-KEY: [API_KEY]" \
  -H "Accept: application/json"
```

### 2. Template Send API Call (Current Implementation)

**File Path:** `server/routes.ts` (lines 2250-2280)

```javascript
// Current template send implementation
app.post('/api/send-template', async (req, res) => {
  try {
    const { signerName, signerEmail } = req.body;
    
    if (!process.env.BOLDSIGN_API_KEY || !process.env.BOLDSIGN_TALENT_TEMPLATE_ID) {
      return res.status(500).json({ error: 'BoldSign configuration missing' });
    }
    
    const payload = {
      templateId: process.env.BOLDSIGN_TALENT_TEMPLATE_ID, // 39f1c84f-999e-4bd4-978c-33b0d0e5e9aa
      templateRoles: [
        {
          roleName: 'Talent',
          signerName: signerName,
          signerEmail: signerEmail
        }
      ],
      documentName: `Talent Agreement - ${signerName}`,
      enableEmbeddedSigning: true
    };

    const response = await axios.post('https://api.boldsign.com/v1/template/send', payload, {
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': process.env.BOLDSIGN_API_KEY
      }
    });

    res.json(response.data);
  } catch (error) {
    console.error('BoldSign API error:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to send document', 
      details: error.response?.data || error.message 
    });
  }
});
```

**Full curl command for template send:**
```bash
curl -X POST https://api.boldsign.com/v1/template/send \
  -H "Content-Type: application/json" \
  -H "X-API-KEY: [API_KEY]" \
  -d '{
    "templateId": "39f1c84f-999e-4bd4-978c-33b0d0e5e9aa",
    "templateRoles": [
      {
        "roleName": "Talent",
        "signerName": "Test User",
        "signerEmail": "test@example.com"
      }
    ],
    "documentName": "Test Talent Agreement",
    "enableEmbeddedSigning": true
  }'
```

## API Response Data

### Template List Response (Latest - June 21, 2025)
```json
{
  "pageDetails": {
    "pageSize": 10,
    "page": 1,
    "totalRecordsCount": 3,
    "totalPages": 1,
    "sortedColumn": "activityDate",
    "sortDirection": "DESC"
  },
  "result": [
    {
      "documentId": "6225f0b2-01c8-45a0-9721-4165cc700011",
      "senderDetail": {
        "name": "Chris Gibbin",
        "emailAddress": "gibbin@somethingmassive.com",
        "userId": "5cea35d4-b626-4126-8838-657e4c81fe3f"
      },
      "ccDetails": [],
      "createdDate": 1750464052,
      "activityDate": 1750464155,
      "activityBy": "gibbin@somethingmassive.com",
      "messageTitle": "TALENT AGREEMENT_6_11_25",
      "status": "Completed",
      "signerDetails": [
        {
          "signerName": "",
          "signerRole": "Talent",
          "signerEmail": "",
          "phoneNumber": null,
          "status": "NotCompleted",
          "enableAccessCode": false,
          "enableEmailOTP": false,
          "imposeAuthentication": "None",
          "deliveryMode": "Email",
          "allowFieldConfiguration": false,
          "userId": null,
          "order": 1,
          "signerType": "Signer",
          "hostEmail": null,
          "hostName": null,
          "hostUserId": null,
          "signType": "Single"
        }
      ],
      "enableSigningOrder": false,
      "templateName": "Talent template",
      "templateDescription": "",
      "accessType": "Edit",
      "accessTid": "",
      "isTemplate": false,
      "behalfOf": null,
      "templateLabels": [],
      "labels": [],
      "brandId": "f902b4e2-4454-4e5f-9959-887d465d36df"
    },
    {
      "documentId": "f235d0ff-132a-4152-962f-714dd57486de",
      "senderDetail": {
        "name": "Chris Gibbin",
        "emailAddress": "gibbin@somethingmassive.com",
        "userId": "5cea35d4-b626-4126-8838-657e4c81fe3f"
      },
      "ccDetails": [],
      "createdDate": 1750463495,
      "activityDate": 1750463811,
      "activityBy": "gibbin@somethingmassive.com",
      "messageTitle": "TALENT AGREEMENT",
      "status": "Completed",
      "signerDetails": [
        {
          "signerName": "",
          "signerRole": "Talent",
          "signerEmail": "",
          "phoneNumber": null,
          "status": "NotCompleted",
          "enableAccessCode": false,
          "enableEmailOTP": false,
          "imposeAuthentication": "None",
          "deliveryMode": "Email",
          "allowFieldConfiguration": false,
          "userId": null,
          "order": 1,
          "signerType": "Signer",
          "hostEmail": null,
          "hostName": null,
          "hostUserId": null,
          "signType": "Single"
        }
      ],
      "enableSigningOrder": false,
      "templateName": "Talent Template",
      "templateDescription": "",
      "accessType": "Edit",
      "accessTid": "",
      "isTemplate": false,
      "behalfOf": null,
      "templateLabels": [],
      "labels": [],
      "brandId": "f902b4e2-4454-4e5f-9959-887d465d36df"
    },
    {
      "documentId": "39f1c84f-999e-4bd4-978c-33b0d0e5e9aa",
      "senderDetail": {
        "name": "Chris Gibbin",
        "emailAddress": "gibbin@somethingmassive.com",
        "userId": "5cea35d4-b626-4126-8838-657e4c81fe3f"
      },
      "ccDetails": [],
      "createdDate": 1750455686,
      "activityDate": 1750455752,
      "activityBy": "gibbin@somethingmassive.com",
      "messageTitle": "TALENT AGREEMENT_6_11_25",
      "status": "Completed",
      "signerDetails": [
        {
          "signerName": "",
          "signerRole": "Talent",
          "signerEmail": "",
          "phoneNumber": null,
          "status": "NotCompleted",
          "enableAccessCode": false,
          "enableEmailOTP": false,
          "imposeAuthentication": "None",
          "deliveryMode": "Email",
          "allowFieldConfiguration": false,
          "userId": null,
          "order": 1,
          "signerType": "Signer",
          "hostEmail": null,
          "hostName": null,
          "hostUserId": null,
          "signType": "Single"
        }
      ],
      "enableSigningOrder": false,
      "templateName": "Talent template",
      "templateDescription": "",
      "accessType": "Edit",
      "accessTid": "",
      "isTemplate": false,
      "behalfOf": null,
      "templateLabels": [],
      "labels": [],
      "brandId": "f902b4e2-4454-4e5f-9959-887d465d36df"
    }
  ]
}
```

### Template Send Error Response
```json
{
  "errors": {
    "templateId": [
      "The templateId field is required.",
      "Provide valid document id."
    ]
  },
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "traceId": "00-3470d8e9cca0c2cbd1d735abbe324f57-5be79b6cfb8f1673-00"
}
```

## Key Observations

1. **Multiple Documents**: We now have 3 documents in the template list:
   - `6225f0b2-01c8-45a0-9721-4165cc700011` (Most recent, "Talent template")
   - `f235d0ff-132a-4152-962f-714dd57486de` ("Talent Template")  
   - `39f1c84f-999e-4bd4-978c-33b0d0e5e9aa` (Original, "Talent template")

2. **Template Status**: ALL documents show `"isTemplate": false` despite being returned by `/v1/template/list`
3. **Document Status**: All show "Completed" status with identical signer role structure
4. **Signer Role**: All use `"signerRole": "Talent"` which matches our API calls
5. **Brand ID**: All share the same `brandId: "f902b4e2-4454-4e5f-9959-887d465d36df"`

## Integration Context

### Project Structure
- **Frontend**: React with TypeScript
- **Backend**: Node.js/Express with TypeScript  
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Session-based with role management

### Registration Flow
1. User completes creator registration form
2. System creates user account and creator profile atomically
3. BoldSign agreement should be automatically sent
4. Registration completes successfully regardless of BoldSign status (fallback handling)

### Current Environment Variables
```bash
BOLDSIGN_API_KEY=[configured]
BOLDSIGN_TALENT_TEMPLATE_ID=39f1c84f-999e-4bd4-978c-33b0d0e5e9aa
```

## Specific Test Results

We tested all three template IDs with identical payloads. Here are the specific curl commands and responses:

### Test 1: Template ID `6225f0b2-01c8-45a0-9721-4165cc700011`
```bash
curl -X POST https://api.boldsign.com/v1/template/send \
  -H "Content-Type: application/json" \
  -H "X-API-KEY: [API_KEY]" \
  -d '{
    "templateId": "6225f0b2-01c8-45a0-9721-4165cc700011",
    "templateRoles": [{"roleName": "Talent", "signerName": "Test User", "signerEmail": "test@example.com"}],
    "documentName": "Test Agreement",
    "enableEmbeddedSigning": true
  }'
```

### Test 2: Template ID `f235d0ff-132a-4152-962f-714dd57486de`
### Test 3: Template ID `39f1c84f-999e-4bd4-978c-33b0d0e5e9aa`

All three return the same validation error: `"Provide valid document id."`

## Questions for BoldSign Support

1. **Template vs Document Confusion**: Why does `/v1/template/list` return documents with `"isTemplate": false`? Should actual templates show `"isTemplate": true`?

2. **API Endpoint Selection**: Should we be using `/v1/document/send` instead of `/v1/template/send` for these completed documents?

3. **Template Creation Process**: What's the exact process to convert a completed document into a reusable template that works with `/v1/template/send`?

4. **Embedded Signing Implementation**: Once we have a proper template ID, what's the complete payload structure for embedded signing?

5. **Dashboard vs API**: Are there templates created in the dashboard that don't appear in the API response? Should we be looking elsewhere for actual templates?

## Expected Outcome

We need to automatically send talent agreements during user registration with embedded signing URLs that can be integrated into our React frontend workflow.

## Additional Files for Reference

- Full backend implementation: `server/routes.ts` (lines 2200-2350)
- BoldSign service layer: `server/services/boldsign-http.ts`
- Registration testing: `test-atomic-creator-registration.mjs`

Please let us know the correct approach to enable embedded signing with our existing template/document structure.