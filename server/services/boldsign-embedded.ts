import { DocumentApi, TemplateApi, SendForSignFromTemplateForm, Role } from "boldsign";

const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;

if (!BOLDSIGN_API_KEY) {
  throw new Error("BOLDSIGN_API_KEY environment variable is required");
}

const documentApi = new DocumentApi();
documentApi.setApiKey(BOLDSIGN_API_KEY);

// Template IDs for different agreement types - loaded from environment for security
const TEMPLATE_IDS = {
  TALENT: process.env.BOLDSIGN_TALENT_TEMPLATE_ID || "6225f0b2-01c8-45a0-9721-4165cc700011",
  CREATOR: process.env.BOLDSIGN_CREATOR_TEMPLATE_ID || "cdba9b15-5141-4a47-8bbc-cfe7d4fc3c38", 
  PHOTOGRAPHER: process.env.BOLDSIGN_PHOTOGRAPHER_TEMPLATE_ID || "13f09899-f82f-4dff-bfad-9f5cf32e3f86",
  CLIENT: process.env.BOLDSIGN_CLIENT_TEMPLATE_ID || "f7755aff-c142-48df-b639-52fa01d5670d",
};

interface EmbeddedSigningRequest {
  templateId: string;
  signerName: string;
  signerEmail: string;
  signerRole: string;
  redirectUrl?: string;
}

interface MultiRoleEmbeddedSigningRequest {
  templateId: string;
  roles: {
    signerName: string;
    signerEmail: string;
    signerRole: string;
    roleIndex: number;
  }[];
  redirectUrl?: string;
}

interface EmbeddedSigningResponse {
  success: boolean;
  sendUrl?: string;
  documentId?: string;
  error?: string;
}

function createRole(
  index: number,
  name: string,
  email: string,
  roleName: string,
): Role {
  const role = new Role();
  role.roleIndex = index;
  role.signerName = name;
  role.signerEmail = email;
  role.signerRole = roleName;
  return role;
}

// Multi-role support (e.g., Creator + Agency)
export async function createMultiRoleEmbeddedSigningUrl(
  request: MultiRoleEmbeddedSigningRequest,
): Promise<EmbeddedSigningResponse> {
  try {
    console.log("Creating multi-role embedded signing URL...");
    console.log("Template ID:", request.templateId);
    console.log("Roles:", request.roles);
    
    const roles = request.roles.map((r) =>
      createRole(r.roleIndex, r.signerName, r.signerEmail, r.signerRole),
    );

    // Create the form object for BoldSign with only valid SDK properties
    const form = new SendForSignFromTemplateForm();
    form.roles = roles;
    // Note: redirectUrl is handled separately in getEmbeddedSignLink

    console.log("BoldSign form created with", roles.length, "roles");

    // Initialize TemplateApi for sending using template
    const sendTemplateApi = new TemplateApi();
    sendTemplateApi.setApiKey(BOLDSIGN_API_KEY);
    
    // Use the correct method signature: templateId, form object
    const result = await sendTemplateApi.sendUsingTemplate(request.templateId, form);
    console.log("BoldSign document created successfully, ID:", result.documentId);

    if (!result.documentId) {
      throw new Error("No documentId returned from BoldSign");
    }

    // Get embedded sign link for the first signer (Creator)
    const firstSignerEmail = request.roles[0]?.signerEmail;
    if (!firstSignerEmail) {
      throw new Error("Missing signer email for embedded sign link");
    }

    console.log("Getting embedded sign link for first signer");
    const linkResult = await documentApi.getEmbeddedSignLink(
      result.documentId,
      firstSignerEmail,
      request.redirectUrl
    );
    console.log("BoldSign embedded sign link generated successfully");
    
    if (!linkResult.signLink) {
      throw new Error("No signLink returned from BoldSign");
    }

    return {
      success: true,
      sendUrl: linkResult.signLink,
      documentId: result.documentId,
    };
  } catch (error) {
    console.error("BoldSign multi-role signing error:", error.message);
    // Log error details only in development
    if (process.env.NODE_ENV === 'development') {
      console.error("Error details:", error.response?.data || error);
    }
    return {
      success: false,
      error:
        error.message || "Failed to create multi-role embedded signing URL",
    };
  }
}

// Single-signer flow
export async function createAndGetEmbeddedSignLink({
  templateId,
  signerName,
  signerEmail,
  signerRole,
  redirectUrl = "https://distinkt.co/director/dashboard?agreement=completed",
}: EmbeddedSigningRequest): Promise<EmbeddedSigningResponse> {
  try {
    console.log("Creating single-signer embedded signing URL...");
    // Create the form object for BoldSign with only valid SDK properties
    const form = new SendForSignFromTemplateForm();
    form.roles = [createRole(1, signerName, signerEmail, signerRole)];
    // Note: redirectUrl is handled in getEmbeddedSignLink

    // Initialize TemplateApi for sending using template
    const sendTemplateApi = new TemplateApi();
    sendTemplateApi.setApiKey(BOLDSIGN_API_KEY);
    
    const result = await sendTemplateApi.sendUsingTemplate(templateId, form);

    if (!result.documentId) {
      throw new Error("No documentId returned from BoldSign");
    }

    const linkResult = await documentApi.getEmbeddedSignLink(
      result.documentId,
      signerEmail,
      redirectUrl
    );
    if (!linkResult.signLink) {
      throw new Error("No signLink returned from BoldSign");
    }

    return {
      success: true,
      sendUrl: linkResult.signLink,
      documentId: result.documentId,
    };
  } catch (error) {
    console.error("BoldSign signing error:", error);
    return {
      success: false,
      error: error.message || "Failed to create embedded signing link",
    };
  }
}

// Backward compatibility
export async function createEmbeddedSigningUrl(
  request: EmbeddedSigningRequest,
): Promise<EmbeddedSigningResponse> {
  return createAndGetEmbeddedSignLink(request);
}

// Convenience wrappers
export async function createTalentAgreementSigningUrl(
  name: string,
  email: string,
): Promise<EmbeddedSigningResponse> {
  return createEmbeddedSigningUrl({
    templateId: TEMPLATE_IDS.TALENT,
    signerName: name,
    signerEmail: email,
    signerRole: "Talent",
    redirectUrl: "https://distinkt.co/director/dashboard?agreement=completed",
  });
}

export async function createCreatorAgreementSigningUrl(
  name: string,
  email: string,
): Promise<EmbeddedSigningResponse> {
  // Creators have 2 signers: Creator & Agency
  return createMultiRoleEmbeddedSigningUrl({
    templateId: TEMPLATE_IDS.CREATOR,
    roles: [
      {
        roleIndex: 1,
        signerName: name,
        signerEmail: email,
        signerRole: "Creator",
      },
      {
        roleIndex: 2,
        signerName: "Distinkt Agency",
        signerEmail: "admin@distinkt.co",
        signerRole: "Agency",
      },
    ],
    redirectUrl: "https://distinkt.co/creator/dashboard?agreement=completed",
  });
}

export async function createPhotographerAgreementSigningUrl(
  name: string,
  email: string,
): Promise<EmbeddedSigningResponse> {
  try {
    console.log("Creating photographer agreement with minimal parameters...");
    
    // Create minimal form for photographer template
    const form = new SendForSignFromTemplateForm();
    form.roles = [createRole(1, name, email, "Talent")];
    // Note: redirectUrl is handled in getEmbeddedSignLink

    // Initialize TemplateApi for sending using template
    const sendTemplateApi = new TemplateApi();
    sendTemplateApi.setApiKey(BOLDSIGN_API_KEY);

    // Send the template with minimal parameters
    const result = await sendTemplateApi.sendUsingTemplate(
      TEMPLATE_IDS.PHOTOGRAPHER,
      form
    );

    if (!result.documentId) {
      throw new Error("No document ID returned from BoldSign");
    }

    console.log("Document created successfully:", result.documentId);

    // Get embedded signing link
    const linkResult = await documentApi.getEmbeddedSignLink(
      result.documentId,
      email,
      "https://distinkt.co/photographer/dashboard?agreement=completed"
    );

    if (!linkResult.signLink) {
      throw new Error("No signLink returned from BoldSign");
    }

    return {
      success: true,
      sendUrl: linkResult.signLink,
      documentId: result.documentId,
    };
  } catch (error) {
    console.error("Photographer BoldSign signing error:", error);
    return {
      success: false,
      error: error.message || "Failed to create photographer signing link",
    };
  }
}

export async function createClientAgreementSigningUrl(
  name: string,
  email: string,
): Promise<EmbeddedSigningResponse> {
  return createEmbeddedSigningUrl({
    templateId: TEMPLATE_IDS.CLIENT,
    signerName: name,
    signerEmail: email,
    signerRole: "Client",
    redirectUrl: "https://distinkt.co/client/dashboard?agreement=completed",
  });
}

export { TEMPLATE_IDS };
