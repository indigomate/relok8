import Image from "next/image";
import { ArrowUpRight, BadgePercent } from "lucide-react";
import { money } from "../lib/market";
import { categories, previewPromotions } from "../lib/promotions";

const featuredCategories = [
  {
    category: categories[1],
    image: "/phones/headphones.webp",
    alt: "Black over-ear wireless headphones",
    className: "category-feature--tech",
  },
  {
    category: categories[0],
    image: "/phones/groceries.webp",
    alt: "A grocery bag with fruit, vegetables and pantry essentials",
    className: "category-feature--groceries",
  },
  {
    category: categories[2],
    image: "/phones/fashion-hoodie.webp",
    alt: "Dark charcoal pullover hoodie",
    className: "category-feature--fashion",
  },
];

export function Discovery() {
  return (
    <section id="discovery" className="editorial-discovery">
      <div className="wrap">
        <div className="editorial-heading" data-reveal>
          <div>
            <small>SHOPPING CATEGORIES</small>
            <h2>
              Promotions for the things <mark>you buy.</mark>
            </h2>
          </div>
          <p>
            From everyday essentials to your next big purchase. We’re building
            Uvali to bring relevant promotions together across these
            categories.
          </p>
        </div>

        <div className="category-mosaic" data-reveal data-reveal-delay="1">
          {featuredCategories.map(({ category, image, alt, className }) => (
            <article className={`category-feature ${className}`} key={category.name}>
              <Image
                src={image}
                alt={alt}
                width={620}
                height={540}
                sizes="(max-width: 700px) 92vw, 42vw"
                loading="eager"
              />
              <div className="category-feature__label">
                <span>{category.symbol}</span>
                <h3>{category.name}</h3>
                <ArrowUpRight aria-hidden />
              </div>
            </article>
          ))}

          <div className="category-index" aria-label="More shopping categories">
            {categories.slice(3).map((category) => (
              <div key={category.name}>
                <i style={{ background: category.tint }} aria-hidden>
                  {category.symbol}
                </i>
                <span>
                  <strong>{category.name}</strong>
                  <small>{category.description}</small>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          className="deal-rail"
          aria-label="Promotion highlights"
          data-reveal
          data-reveal-delay="2"
        >
          <div className="deal-rail__intro">
            <BadgePercent aria-hidden />
            <span>
              <strong>Deals worth knowing</strong>
              <small>Relevant offers, gathered in one place.</small>
            </span>
          </div>
          <div className="deal-rail__items">
            {previewPromotions.map((promotion) => (
              <div className="deal-chip" key={promotion.id}>
                <Image
                  src={promotion.image}
                  alt=""
                  width={76}
                  height={64}
                  sizes="76px"
                  loading="eager"
                />
                <span>
                  <strong>{promotion.name}</strong>
                  <small>
                    {money(promotion.price)} · <b>Offer</b>
                  </small>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
