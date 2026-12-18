import { ownershipMailConfig, sendOwnershipInquiry, validEmail } from "../../../server/ownership-mail";

export const runtime = "nodejs";

const maxRequestBytes = 16384;
const mailUnavailable = "We couldn’t send your request right now. Please try again later.";

function response(body, status) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function readSubmission(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    bytes += value.byteLength;
    if (bytes > maxRequestBytes) {
      await reader.cancel();
      throw new Error("Request too large");
    }
    text += decoder.decode(value, { stream: true });
  }
}

function validate(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || input.website) return null;

  const value = (key) => typeof input[key] === "string" ? input[key].trim() : "";
  const inquiry = {
    name: value("name"),
    email: value("email"),
    address: value("address"),
    phone: value("phone"),
    comment: value("comment"),
  };
  const digits = inquiry.phone.replace(/\D/g, "");

  if (!inquiry.name || inquiry.name.length > 120 ||
      inquiry.email.length > 254 || !validEmail(inquiry.email) ||
      !inquiry.address || inquiry.address.length > 400 ||
      digits.length < 10 || digits.length > 15 || inquiry.phone.length > 28 ||
      !/^\+?[0-9(). -]+$/.test(inquiry.phone) || inquiry.comment.length > 1600) {
    return null;
  }

  return inquiry;
}

export async function POST(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!host || (origin !== `https://${host}` && origin !== `http://${host}`) ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return response({ error: "Please use the ownership inquiry form to send your request." }, 403);
  }

  const config = ownershipMailConfig();
  if (!config) return response({ error: mailUnavailable }, 503);

  let inquiry;
  try {
    inquiry = validate(await readSubmission(request));
  } catch {
    return response({ error: "We couldn’t read the request. Please check your entries and try again." }, 400);
  }

  if (!inquiry) {
    return response({ error: "Enter your name, a valid email, your mailing address, and a valid cell number." }, 400);
  }

  try {
    await sendOwnershipInquiry(config, inquiry);
    return response({ ok: true }, 200);
  } catch (error) {
    const safeCodes = ["EAUTH", "ECONNECTION", "ETIMEDOUT", "ESOCKET", "EENVELOPE", "EMESSAGE", "EDNS", "ETLS", "EPROTOCOL"];
    console.error("Ownership inquiry email delivery failed.", { code: safeCodes.includes(error?.code) ? error.code : "UNKNOWN", responseCode: Number.isInteger(error?.responseCode) ? error.responseCode : null });
    return response({ error: mailUnavailable }, 502);
  }
}
