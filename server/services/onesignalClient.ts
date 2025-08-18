// server/services/onesignalClient.ts
import fetch from "node-fetch";

const APP_ID = process.env.ONESIGNAL_APP_ID!;
const REST = process.env.ONESIGNAL_REST_API_KEY!;

async function osPost(path: string, body: any) {
  const res = await fetch(`https://api.onesignal.com/apps/${APP_ID}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REST}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`OneSignal POST ${path} ${res.status}: ${await res.text()}`);
  return res.json();
}

export async function upsertUser(params: {
  externalId: string;
  email?: string;
  lang?: string;
  createEmailSub?: boolean; // only if opted-in
}) {
  const subscriptions = params.createEmailSub && params.email
    ? [{ type: "Email", token: params.email }]
    : undefined;

  // OneSignal requires at least one alias or subscription
  // If no email subscription, use external_id as the primary identifier
  const userData: any = {
    external_id: params.externalId,
    properties: { lang: params.lang || "en" },
  };

  // Add subscriptions if available, otherwise OneSignal will use external_id as primary identifier
  if (subscriptions) {
    userData.subscriptions = subscriptions;
  }

  return osPost("/users", userData);
}

export async function postEvent(externalId: string, name: string, properties?: Record<string, any>) {
  return osPost(`/users/by/external_id/${externalId}/events`, {
    event: { name, ...(properties ? { properties } : {}) },
  });
}