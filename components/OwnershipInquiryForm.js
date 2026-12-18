"use client";

import { useState } from "react";

export default function OwnershipInquiryForm({ available }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!available || pending) return;

    const form = event.currentTarget;
    const body = JSON.stringify(Object.fromEntries(new FormData(form)));
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/ownership-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        form.reset();
        setSent(true);
      } else {
        setError(result.error || "We couldn’t send your request. Please try again.");
      }
    } catch {
      setError("We couldn’t send your request. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div className="inquiry-notice" role="status">
        <h2>Thank you for reaching out.</h2>
        <p>Your request was sent to the district team.</p>
      </div>
    );
  }

  return (
    <form className="inquiry-form" method="post" action="/api/ownership-inquiry" onSubmit={submit} aria-busy={pending}>
      {!available && <p id="delivery-status" className="inquiry-notice">This form will accept inquiries once email delivery is set up.</p>}
      <fieldset disabled={!available || pending}>
        <legend>All fields are required except your comment or question.</legend>
        <div className="inquiry-fields">
          <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
          <label>Cell number<input name="phone" type="tel" autoComplete="tel" required minLength={10} maxLength={28} /></label>
          <label>Mailing address
            <textarea name="address" autoComplete="street-address" required maxLength={400} rows={3}
              aria-describedby="address-help" />
            <small id="address-help">Include street address, city, state, and ZIP code.</small>
          </label>
          <label className="inquiry-wide">Comment or question <small>(optional)</small>
            <textarea name="comment" maxLength={1600} rows={4} />
          </label>
          <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        </div>
        <p className="inquiry-privacy">The District 3504 team will use these details to follow up on your request.</p>
        <button className="btn-primary" type="submit" aria-describedby={available ? undefined : "delivery-status"}>
          {pending ? "Sending…" : "Send ownership inquiry"}
        </button>
      </fieldset>
      {error && <p className="inquiry-notice" role="alert">{error}</p>}
    </form>
  );
}
