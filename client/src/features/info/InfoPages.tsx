import React from "react";
import { Link } from "react-router-dom";
import { PageBand } from "../../components/PageBand";
import { useSettings } from "../orders/api";

const UPDATED = "19 December 2026";
const link = "font-semibold text-pink-deep underline underline-offset-2";

const Layout: React.FC<{ title: string; text: string; tone?: "blue" | "sun"; dated?: boolean; children: React.ReactNode }> = ({
  title,
  text,
  tone = "blue",
  dated,
  children,
}) => (
  <>
    <PageBand title={title} text={text} tone={tone} />
    <div className="max-w-2xl mx-auto px-4 sm:px-6 pb-20 space-y-8 text-base text-text leading-relaxed">
      {children}
      {dated && <p className="text-sm text-muted">Last updated: {UPDATED}</p>}
    </div>
  </>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-3">
    <h2 className="text-2xl font-display text-text">{title}</h2>
    {children}
  </section>
);

const List: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="list-disc pl-5 space-y-2">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

const ContactLink: React.FC = () => (
  <Link to="/contact" className={link}>
    contact us
  </Link>
);

export const DeliveryReturnsPage: React.FC = () => (
  <Layout title="Delivery & Returns" text="Where we deliver, how long it takes, and what happens if something goes wrong." dated>
    <Section title="Delivery">
      <List
        items={[
          "We deliver in and around Hyderabad only for now, to PIN codes starting with 500, 501 or 502.",
          "Ready artworks usually arrive in 3 to 4 days. Busy periods can take a little longer.",
          "Custom artworks are painted first. Your price quote tells you about how many days that takes, and delivery follows.",
          "Any delivery fee is shown at checkout before you pay. Custom artwork prices include delivery.",
        ]}
      />
    </Section>
    <Section title="Returns">
      <p>
        Each piece is made by hand, and most are one of a kind, so we do not take returns or exchanges if you change
        your mind. Please look at the photos and size carefully, and ask us anything before you order.
      </p>
    </Section>
    <Section title="Damaged or wrong artwork">
      <p>
        If your artwork arrives damaged, or is not the one you ordered, we will put it right. <ContactLink /> within 48
        hours of delivery with your order number and clear photos of the artwork and its packaging.
      </p>
      <p>We will repair it, replace it or refund you. As many pieces cannot be painted twice, this is often a refund.</p>
    </Section>
    <Section title="Cancelling">
      <List
        items={[
          "Ready artworks: contact us before the order is shipped and we will cancel it and refund you in full.",
          "Custom artworks: the advance is refunded in full if you cancel before painting starts. Once painting has started it is not refundable, because it pays for work and materials already used.",
          "If we have to cancel, you get back everything you paid.",
        ]}
      />
    </Section>
    <Section title="Refunds">
      <p>
        Refunds go back to the way you paid. Once we send one, your bank usually takes 5 to 7 working days to show it.
      </p>
    </Section>
    <p className="text-sm text-muted">Nothing here takes away the rights you have under Indian consumer law.</p>
  </Layout>
);

export const PrivacyPage: React.FC = () => (
  <Layout title="Privacy Policy" text="What we keep, why we need it, and who else sees it." dated>
    <Section title="What we collect">
      <List
        items={[
          "Your name and email address, when you sign in with Google. We never see your Google password.",
          "Your delivery addresses and mobile number, when you add them.",
          "Your orders, custom artwork requests, reference photos and messages to us.",
          "Basic technical details, such as your internet address, which help keep the site safe.",
        ]}
      />
    </Section>
    <Section title="How we use it">
      <p>We use it to take and deliver your orders, paint custom artworks, reply to you and prevent misuse. We do not sell it.</p>
    </Section>
    <Section title="Who helps us run the shop">
      <List
        items={[
          "Google Firebase handles sign-in and stores shop records.",
          "Razorpay takes payments. Your card and UPI details go to them, not to us.",
          "Cloudinary stores photos, including reference photos you upload.",
          "Render hosts the website.",
          "Whoever delivers your order gets your name, address and mobile number.",
        ]}
      />
      <p>Some of these companies may store data outside India. We may also share details when the law requires it.</p>
    </Section>
    <Section title="On your device">
      <p>
        Your browser remembers your cart and keeps you signed in. We do not use advertising trackers. Fonts are loaded
        from Google, and Razorpay may use its own cookies when you pay.
      </p>
    </Section>
    <Section title="Reference photos">
      <p>
        Please only send photos you are allowed to use. They are used to paint your artwork. Uploaded photos have long,
        hard-to-guess web addresses, but anyone who has the exact address could open them.
      </p>
    </Section>
    <Section title="Your choices">
      <p>
        You can remove saved addresses at checkout. To see, correct or delete the rest of your information, <ContactLink />.
        We may need to keep order and payment records for tax and legal reasons.
      </p>
    </Section>
  </Layout>
);

export const TermsPage: React.FC = () => (
  <Layout title="Terms of Service" text="The simple rules for buying from vybs.studio." dated>
    <Section title="Artworks">
      <List
        items={[
          "Artworks are made by hand. Colours can look slightly different on your screen.",
          "Prices are in Indian rupees. The total at checkout is what you pay.",
          "Your artwork is held for 30 minutes while you pay. If payment is not finished, it goes back on sale.",
        ]}
      />
    </Section>
    <Section title="Custom artworks">
      <List
        items={[
          "Sending a request is free. Nothing is agreed until you accept a price and pay the advance.",
          "The rest is due when the artwork is finished, before we send it.",
          "Photos are a guide. A painting is an artist's view, not an exact copy.",
          "We may turn down a request, for example if it copies someone else's work or is offensive.",
        ]}
      />
    </Section>
    <Section title="Copyright">
      <p>
        Buying an artwork gives you the piece itself. Vybhavi keeps the copyright in her original work, so please do not
        sell copies or prints of it. She may show finished pieces on this site and on Instagram. Tell us before you order
        if you want a custom piece kept private.
      </p>
    </Section>
    <Section title="Delivery, returns and refunds">
      <p>
        These are covered on our{" "}
        <Link to="/delivery-returns" className={link}>
          Delivery & Returns
        </Link>{" "}
        page, which is part of these terms.
      </p>
    </Section>
    <Section title="Problems">
      <p>
        If something is wrong, <ContactLink /> first and we will try to sort it out. Indian law applies to these terms.
      </p>
    </Section>
  </Layout>
);

export const AboutPage: React.FC = () => (
  <Layout title="About vybs.studio" text="Handmade art by Vybhavi, painted in Hyderabad." tone="sun">
    <p>
      vybs.studio is the home of Vybhavi's paintings. Every piece is made by hand by one artist, from the first sketch to
      the last brush stroke.
    </p>
    <p>
      You can buy a finished painting from the shop, or ask for one made just for you. Send an idea or a photo, and
      Vybhavi will reply with a price.
    </p>
    <div className="flex flex-wrap gap-3">
      <Link to="/shop" className="touch-target inline-flex items-center px-6 py-3 rounded-full bg-pink-deep text-white font-semibold">
        Explore artwork
      </Link>
      <Link
        to="/commissions/new"
        className="touch-target inline-flex items-center px-6 py-3 rounded-full border border-border font-semibold"
      >
        Request custom artwork
      </Link>
    </div>
  </Layout>
);

export const ContactPage: React.FC = () => {
  const { data: settings } = useSettings();
  const whatsapp = settings?.whatsappNumber?.replace(/\D/g, "").slice(-10);
  return (
    <Layout title="Contact us" text="Questions about a painting, an order or a custom idea? Send a message." tone="sun">
      <List
        items={[
          ...(whatsapp
            ? [
                <a key="wa" href={`https://wa.me/91${whatsapp}`} target="_blank" rel="noreferrer" className={link}>
                  WhatsApp +91 {whatsapp}
                </a>,
              ]
            : []),
          <a key="a" href="https://instagram.com/artsyvybhs" target="_blank" rel="noreferrer" className={link}>
            Instagram @artsyvybhs
          </a>,
          <a key="b" href="https://instagram.com/viby.art" target="_blank" rel="noreferrer" className={link}>
            Instagram @viby.art
          </a>,
        ]}
      />
      <p>For an order, include your order number, such as VB-2026-0001. You can find it under My Orders.</p>
      <p>For a custom artwork you have already requested, use the messages on its page so everything stays together.</p>
      <p className="text-muted">vybs.studio, Hyderabad, Telangana, India</p>
    </Layout>
  );
};
