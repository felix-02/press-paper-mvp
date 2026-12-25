import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../api/contact.js";

const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const body = {
  name: "Example Institute",
  email: "person@example.org",
  subject: "Update our category",
  message: "Could you review our organisation category?",
};

async function submit(message = body) {
  const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  await handler({ method: "POST", body: message }, response);
  return { status: response.status.mock.calls[0][0], data: response.json.mock.calls[0][0] };
}

describe("contact message references", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "local-test");
    send.mockReset().mockResolvedValue({ error: null });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("matches the confirmation to the support email and the sender's receipt", async () => {
    const { status, data } = await submit();
    expect(status).toBe(200);
    expect(data.reference).toMatch(/^PP-\d{4}$/);
    expect(send).toHaveBeenCalledTimes(2);
    const [[notification], [receipt]] = send.mock.calls;
    expect(notification.replyTo).toBe(body.email);
    expect(notification.subject).toContain(data.reference);
    expect(receipt.to).toBe(body.email);
    expect(receipt.subject).toContain(data.reference);
    expect(receipt.html).toContain(data.reference);
  });

  it("doesn't issue a confirmation when the message cannot be sent", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    send.mockResolvedValueOnce({ error: { message: "Delivery failed" } });
    const { status, data } = await submit();
    expect(status).toBe(500);
    expect(data.reference).toBeUndefined();
    expect(send).toHaveBeenCalledTimes(1);
  });
});
