import Nav from "../../components/Nav";
import Footer from "../../components/Footer";
import OwnershipInquiryForm from "../../components/OwnershipInquiryForm";
import { ownershipMailConfig } from "../../server/ownership-mail";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Request Agency Ownership Information",
  description: "Ask Farmers Insurance District 3504 about agency ownership in Dallas–Fort Worth.",
  robots: { index: false, follow: true },
};

export default function OwnershipInquiry() {
  return (
    <>
      <Nav />
      <main>
        <section className="agency-hero">
          <div className="container">
            <div className="breadcrumb"><a href="/">District 3504</a> / Ownership inquiry</div>
            <h1>Talk with us about agency ownership.</h1>
            <p className="city">Tell us how to reach you and what you’d like to know about owning a Farmers agency in Dallas–Fort Worth.</p>
          </div>
        </section>
        <section className="ownership-section" aria-label="Ownership inquiry">
          <div className="container"><OwnershipInquiryForm available={Boolean(ownershipMailConfig())} /></div>
        </section>
      </main>
      <Footer />
    </>
  );
}
