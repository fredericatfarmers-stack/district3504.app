import nodemailer from "nodemailer";

export function validEmail(value) {
  return /^[^\s<>,;:"()[\]\\@]+@[^\s<>,;:"()[\]\\@]+\.[^\s<>,;:"()[\]\\@]+$/.test(value);
}

export function ownershipMailConfig() {
  // Vercel cannot rename the sensitive username saved under the original spelling.
  const user = process.env.OWNERSHIP_SMTP_USER?.trim() || process.env.OWNERSHIP_SMTP_USE?.trim();
  const password = process.env.OWNERSHIP_SMTP_PASSWORD;
  const from = process.env.OWNERSHIP_MAIL_FROM?.trim() || user;
  const to = (process.env.OWNERSHIP_INQUIRY_TO || "").split(",").map((address) => address.trim());
  const host = process.env.OWNERSHIP_SMTP_HOST || "pro.turbo-smtp.com";
  const port = Number(process.env.OWNERSHIP_SMTP_PORT || 587);
  if (!user || !password || !from || !validEmail(from) ||
      to.length !== 2 || to.some((address) => !validEmail(address)) ||
      to[0].toLowerCase() === to[1].toLowerCase() || !Number.isInteger(port) ||
      port < 1 || port > 65535 || port === 25) {
    return null;
  }

  return { user, password, from, to, host, port };
}

export async function sendOwnershipInquiry(config, inquiry) {
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port !== 465,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  const result = await transporter.sendMail({
    from: { name: "Farmers District 3504 Website", address: config.from },
    to: config.to,
    replyTo: { address: inquiry.email },
    subject: "New agency ownership inquiry | District 3504",
    text: [
      "New request for information about agency ownership.",
      "",
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      `Cell number: ${inquiry.phone}`,
      `Mailing address: ${inquiry.address}`,
      "",
      inquiry.comment ? `Comment or question:\n${inquiry.comment}` : "No comment or question provided.",
    ].join("\n"),
  });

  if (result.accepted.length === 0) throw new Error("No ownership inquiry recipient accepted delivery.");
  // Avoid asking a visitor to resend when the district already received a copy.
  if (result.accepted.length < config.to.length) {
    console.error("Ownership inquiry delivery reached only one configured recipient.");
  }
}
