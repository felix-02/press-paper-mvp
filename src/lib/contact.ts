export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
  company: string;
}

export async function sendContactMessage(form: ContactMessage) {
  const response = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(form),
  });
  const data = await response.json().catch(() => ({})) as { ok?: boolean; error?: string; reference?: string };
  if (!response.ok || data.ok !== true) {
    throw new Error(data.error || "Could not send your message. Please try again.");
  }
  return data.reference;
}
