"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { money } from "../lib/market";
import {
  categories,
  previewPromotions,
  type PreviewPromotion,
} from "../lib/promotions";

import { AfricaMap } from "./AfricaMap";
import { Button } from "./base/buttons/button";
import { PhoneChrome } from "./PhoneChrome";
import {
  House,
  Search,
  Heart,
  ShoppingBasket,
  Headphones,
  Shirt,
  Tag,
  SlidersHorizontal,
  Bell,
} from "lucide-react";
import "./hero.css";

const views = ["For you", "Explore", "Saved"] as const;
type View = (typeof views)[number];

function AppIcon({ kind }: { kind: "home" | "search" | "heart" }) {
  const Icon = { home: House, search: Search, heart: Heart }[kind];
  return <Icon aria-hidden strokeWidth={1.8} />;
}
function CategoryIcon({ index }: { index: number }) {
  const Icon = [ShoppingBasket, Headphones, Shirt, House][index];
  return <Icon aria-hidden strokeWidth={1.7} />;
}

function PromotionPhoto({ deal }: { deal: PreviewPromotion }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="promotion-photo-slide"
      key={deal.id}
      initial={reduce ? false : { x: "12%", opacity: 0.2 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.45 }}
    >
      <Image
        className="headphone-photo"
        src={deal.image}
        alt={deal.imageAlt}
        width={516}
        height={468}
        sizes="(max-width:700px) 190px, 240px"
        priority
      />
    </motion.div>
  );
}

function Screen({
  view,
  deal,
  saved,
  onSave,
  onCompare,
}: {
  view: View;
  deal: PreviewPromotion;
  saved: boolean;
  onSave: () => void;
  onCompare: () => void;
}) {
  if (view === "For you")
    return (
      <>
        <div className="app-wordmark">
          uvali<span>.</span>
          <span className="app-avatar">U</span>
        </div>
        <div className="app-location">
          South Africa <span>Selected market</span>
        </div>
        <h2>
          New offers.
          <br />
          Better finds.
        </h2>
        <div className="app-search">
          <AppIcon kind="search" /> Explore offers & stores
        </div>
        <div className="app-category-row">
          {categories.slice(0, 4).map((c, index) => (
            <span key={c.short}>
              <i style={{ background: c.tint }}>
                <CategoryIcon index={index} />
              </i>
              {c.short}
            </span>
          ))}
        </div>
        <div className="app-offer">
          <div className="app-offer-art">
            <span className="app-sale">{deal.discount}% OFF</span>
            <PromotionPhoto deal={deal} />
          </div>
          <small>{deal.category.toUpperCase()} · MARKET LANE</small>
          <strong>{deal.name}</strong>
          <div className="app-price">
            {money(deal.price)} <del>{money(deal.referencePrice)}</del>
          </div>
          <button className="app-primary" onClick={onCompare}>
            Explore promotions
          </button>
        </div>
      </>
    );
  if (view === "Explore")
    return (
      <>
        <small className="app-eyebrow">MORE OF WHAT MATTERS TO YOU.</small>
        <h2>
          Offers across
          <br />
          your interests.
        </h2>
        <div className="app-product-mini">
          <PromotionPhoto deal={deal} />
          <div>
            <strong>{deal.name}</strong>
            <small>{deal.category} · Market Lane</small>
          </div>
        </div>
        <div className="app-category-row">
          {categories.slice(0, 4).map((c, index) => (
            <span key={c.short}>
              <i style={{ background: c.tint }}>
                <CategoryIcon index={index} />
              </i>
              {c.short}
            </span>
          ))}
        </div>
        <div className="app-comparisons">
          {[
            [deal.name, deal.category + " · Market Lane", money(deal.price)],
            ["House blend coffee", "Groceries · Corner Collective", "R89"],
            ["Stoneware planter", "Home · Parkside Goods", "R119"],
          ].map(([name, category, price]) => (
            <div key={name}>
              <span>
                {name}
                <small>{category}</small>
              </span>
              <b>{price}</b>
            </div>
          ))}
        </div>
        <p className="app-fine">South Africa · Prices shown in ZAR</p>
        <button className="app-primary" onClick={onSave} aria-pressed={saved}>
          {saved ? "Saved to your list" : "Save this offer"}
        </button>
        <p className="app-fine">
          Prices and conditions may vary. Check the retailer’s terms before
          shopping.
        </p>
      </>
    );
  return (
    <>
      <small className="app-eyebrow">YOUR NEXT GOOD FIND</small>
      <h2>Worth keeping.</h2>
      <p className="app-intro">A little planning goes a long way.</p>
      <div className="app-saved-card">
        <div className="app-saved-art">
          <PromotionPhoto deal={deal} />
        </div>
        <div>
          <span className="app-sale">SAVE {money(deal.saving)}</span>
          <strong>{deal.name}</strong>
          <p>Market Lane · South Africa</p>
          <b>{money(deal.price)}</b>
          <small>{deal.validity}</small>
        </div>
      </div>
      <button className="app-primary" onClick={onSave} aria-pressed={saved}>
        {saved ? "Remove saved offer" : "Try saving this offer"}
      </button>
      <p className="app-save-status" role="status">
        {saved
          ? "This offer is saved"
          : "This offer has not been saved"}
      </p>
      <div className="app-offer-details">
        <strong>Know before you buy</strong>
        <p>
          Offer dates, retailer terms and eligibility together in one place.
        </p>
        <small>Offer terms and expiry in one place</small>
      </div>
    </>
  );
}

export function Hero() {
  const [active, setActive] = useState<View>("For you");
  const [promotionIndex, setPromotionIndex] = useState(0);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const deal = previewPromotions[promotionIndex];
  const saved = savedIds.includes(deal.id);
  function toggleSaved() {
    setSavedIds((ids) =>
      ids.includes(deal.id)
        ? ids.filter((id) => id !== deal.id)
        : [...ids, deal.id],
    );
  }
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    if (previewRef.current) observer.observe(previewRef.current);
    return () => observer.disconnect();
  }, []);

  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = matchMedia("(max-width:700px)");
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  function selectView(view: View) {
    setActive(view);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>('[data-switch="' + view + '"]')
        ?.focus({ preventScroll: true }),
    );
  }
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce !== false || !visible) return;
    const timer = window.setInterval(() => {
      if (!document.hidden)
        setPromotionIndex((index) => (index + 1) % previewPromotions.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [reduce, visible]);
  function compare() {
    selectView("Explore");
  }
  return (
    <section id="home" className="promotion-hero" aria-labelledby="hero-title">
      <div className="promotion-layout">
        <div className="promotion-copy">
          <small className="launch-label">
            <i /> EARLY ACCESS · SOUTH AFRICA FIRST
          </small>
          <h1 id="hero-title">
            <span>Always pay less</span>
            <em>by knowing more.</em>
          </h1>
          <p>
            Discover the promotions that matter to you. Uvali is building one
            app for offers across everyday essentials, electronics, fashion and
            more, with a vision for African markets.
          </p>
          <div className="promotion-actions">
            <Button asChild>
              <a href="#access">Get early access</a>
            </Button>
            <Button asChild color="secondary">
              <a href="#discovery">Explore categories</a>
            </Button>
          </div>
          <div className="hero-proof" aria-label="Uvali experience">
            <span>
              <Tag aria-hidden />
              <b>Discover</b>
              <small>relevant promotions</small>
            </span>
            <span>
              <SlidersHorizontal aria-hidden />
              <b>Understand</b>
              <small>the offer details</small>
            </span>
            <span>
              <Bell aria-hidden />
              <b>Keep track</b>
              <small>of what you save</small>
            </span>
          </div>
        </div>
        <div className="promotion-preview" ref={previewRef}>
          <span className="deal-sticker" aria-hidden>
            FRESH
            <br />
            DEALS
          </span>
          <span className="launch-sticker" aria-hidden>
            SOUTH AFRICA FIRST
          </span>
          <div className="iphone-stage" data-active={active}>
            <AfricaMap treatment="hero" />
            {views.map((view) => (
              <motion.div
                key={view}
                className="iphone"
                data-view={view}
                inert={compact && active !== view}
                aria-label={view + " Uvali app screen"}
                initial={false}
                animate={reduce ? {} : { y: [10, 0] }}
                transition={{ duration: 0.5 }}
              >
                <div className="iphone-display">
                  <PhoneChrome
                    saved={savedIds.length > 0}
                    onSaved={() => selectView("Saved")}
                  />
                  <div className="iphone-scroll">
                    <Screen
                      view={view}
                      deal={deal}
                      saved={saved}
                      onSave={toggleSaved}
                      onCompare={compare}
                    />
                  </div>
                  <nav
                    className="iphone-tabs"
                    aria-label={view + " app navigation"}
                  >
                    {views.map((v, i) => (
                      <button
                        key={v}
                        aria-label={v + " screen"}
                        aria-pressed={active === v}
                        onClick={() => selectView(v)}
                      >
                        <AppIcon
                          kind={i === 0 ? "home" : i === 1 ? "search" : "heart"}
                        />
                        <span>{v}</span>
                      </button>
                    ))}
                  </nav>
                  <div className="iphone-home" aria-hidden />
                </div>
                <Image
                  className="iphone-frame"
                  src="/phones/iphone-17-black.png"
                  alt=""
                  width={1350}
                  height={2760}
                  sizes="(max-width:700px) 260px, 330px"
                  priority
                />
              </motion.div>
            ))}
          </div>
          <div
            className="preview-switcher"
            role="group"
            aria-label="Choose app screen"
          >
            {views.map((view) => (
              <button
                key={view}
                data-switch={view}
                aria-pressed={active === view}
                onClick={() => setActive(view)}
              >
                {view}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
