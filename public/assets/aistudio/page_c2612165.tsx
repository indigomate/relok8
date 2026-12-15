import Image from "next/image";
import { Button } from "../components/base/buttons/button";
import {
  AppStoreButton,
  GooglePlayButton,
  GalaxyStoreButton,
} from "../components/base/buttons/app-store-buttons";
import { ShoppingDemo } from "../components/ShoppingDemo";
import { AfricaMap } from "../components/AfricaMap";
import { Signup } from "../components/Signup";
import { MotionExperience } from "../components/MotionExperience";
import {
  BookmarkCheck,
  ListFilter,
  MapPin,
  ShoppingBag,
  Store,
  Tag,
} from "lucide-react";

const links = [
  ["Categories", "#discovery"],
  ["Why Uvali", "#how"],
  ["For retailers", "#retailer-section"],
];
const benefits = [
  {
    icon: Tag,
    title: "Relevant to you",
    body: "Choose your interests and market. Discover promotions across the categories you care about.",
  },
  {
    icon: ListFilter,
    title: "Clear offer details",
    body: "See the price, retailer, validity dates and conditions that help you decide whether an offer fits.",
  },
  {
    icon: BookmarkCheck,
    title: "Good finds, kept together",
    body: "Save offers you want to revisit and keep every good find together.",
  },
] as const;

function Brand() {
  return (
    <a className="brand" href="#home" aria-label="Uvali home">
      <Image
        className="brand-mark"
        src="/brand/uvali-mark.png"
        width={48}
        height={48}
        alt=""
        priority
      />
      <span className="brand-name">
        uvali<span>.</span>
      </span>
    </a>
  );
}
export default function Page() {
  return (
    <>
      <MotionExperience />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header>
        <div className="nav">
          <Brand />
          <nav aria-label="Main navigation">
            {links.map(([label, url]) => (
              <a href={url} key={url}>
                {label}
              </a>
            ))}
          </nav>
          <Button asChild color="secondary">
            <a href="#access">Get early access</a>
          </Button>
        </div>
      </header>
      <main id="main">
        <ShoppingDemo />
        <section id="how" className="why-editorial">
          <div className="wrap">
            <div className="why-intro" data-reveal>
              <div>
                <small>WHY UVALI</small>
                <h2>
                  More knowing.
                  <br />
                  Better shopping <mark>decisions.</mark>
                </h2>
                <p>
                  One app designed to make promotions easier to discover,
                  understand and keep track of.
                </p>
              </div>
              <div className="type-poster" aria-hidden>
                <span>KNOW</span>
                <span>MORE</span>
                <i>PAY LESS</i>
              </div>
            </div>
            <div className="benefit-list" data-reveal data-reveal-delay="1">
              {benefits.map(({ icon: BenefitIcon, title, body }, i) => {
                return (
                  <article key={title}>
                    <span className="benefit-number">0{i + 1}</span>
                    <BenefitIcon aria-hidden />
                    <div>
                      <h3>{title}</h3>
                      <p>{body}</p>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="offer-promise" data-reveal data-reveal-delay="2">
              <strong>Know the details before you buy.</strong>
              <p>
                Clear sources, expiry information and retailer terms stay
                together, so you can decide with confidence.
              </p>
            </div>
          </div>
        </section>
        <section className="market-story" id="vision">
          <div className="wrap market-story__grid">
            <figure className="market-map" data-reveal>
              <AfricaMap treatment="launch" />
              <figcaption>A vision across African markets</figcaption>
            </figure>
            <div className="market-story__copy" data-reveal data-reveal-delay="1">
              <small>BUILT FOR AFRICAN MARKETS</small>
              <h2>Different markets. One reason to know more.</h2>
              <p>
                Our ambition is to bring promotions across African markets into
                one useful app, with offers relevant to your country, currency
                and interests.
              </p>
              <div className="market-start">
                <MapPin aria-hidden />
                <div>
                  <strong>Starting in South Africa</strong>
                  <p>
                    Additional markets, participating retailers and launch
                    dates will be announced as they’re confirmed.
                  </p>
                </div>
              </div>
              <Button asChild>
                <a href="#access">Be part of what’s coming</a>
              </Button>
            </div>
          </div>
        </section>
        <section id="access" className="access-stage">
          <div className="wrap access-shell">
            <div className="access-copy" data-reveal>
              <small>EARLY ACCESS</small>
              <h2>Join early access.</h2>
              <p>
                Be among the first to hear when Uvali becomes available.
                Discover. Explore. Save. All built around the promotions that
                matter to you.
              </p>
              <div className="access-paths" aria-hidden>
                <span>
                  <ShoppingBag /> Shopper
                </span>
                <span>
                  <Store /> Retailer
                </span>
              </div>
            </div>
            <div className="access-form" data-reveal data-reveal-delay="1">
              <Signup />
              <div className="store-badges" aria-label="App availability">
                <GooglePlayButton />
                <AppStoreButton />
                <GalaxyStoreButton />
              </div>
              <p className="store-availability">
                Downloads will open after launch. Join early access for
                availability news.
              </p>
            </div>
          </div>
        </section>
        <section
          id="retailer-section"
          className="wrap retailer-invitation"
          data-reveal
        >
          <Store aria-hidden />
          <div>
            <small>FOR RETAILERS & BRANDS</small>
            <h3>Bring your promotions to interested shoppers.</h3>
            <p>
              Share your offers with shoppers looking for their next good find.
            </p>
          </div>
          <Button asChild color="secondary">
            <a href="#retailer-access">Register retailer interest</a>
          </Button>
        </section>
        <section className="wrap faq-section" data-reveal>
          <small>COMMON QUESTIONS</small>
          <h2>Good to know.</h2>
          <div className="faq-grid">
            {[
            [
              "Is Uvali available yet?",
              "Uvali is preparing to launch in South Africa. Join early access to hear when downloads open.",
            ],
            [
              "Which products and markets will Uvali cover?",
              "Uvali brings together categories from groceries and electronics to fashion and home products, starting in South Africa.",
            ],
            [
              "How does Uvali make offer details easier to understand?",
              "Each offer brings the retailer, price, validity dates and relevant conditions together in one clear view.",
            ],
            [
              "How will I know whether an offer applies to me?",
              "Check the offer source, applicable market, validity dates and retailer conditions before purchasing.",
            ],
            [
              "Where will I buy the products?",
              "Purchasing options depend on each participating retailer. The offer details will show you where to continue.",
            ],
            [
              "How can retailers get involved?",
              "Select “A retailer” in the early-access form and enter your store name and email. We’ll contact you with the next steps.",
            ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <Brand />
        <span className="footer-location">
          <AfricaMap treatment="footer" />
          Always pay less by knowing more.
        </span>
        <a href="#home">Back to top</a>
      </footer>
    </>
  );
}
