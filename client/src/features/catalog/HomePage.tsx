import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Product } from "@art-store/shared";
import { useCategories, useProducts } from "./api";
import { useSettings } from "../orders/api";
import { PaintDrip } from "../../components/PaintDrip";
import { ProductCard } from "../../components/ProductCard";
import { sizedImage } from "../../lib/images";

const TILE_COLOURS = ["bg-blue-deep text-white", "bg-leaf text-text", "bg-pink text-text", "bg-sun text-text"];

const STEPS = [
  ["Share your idea", "Describe it, and add photos if you have them."],
  ["Get a price", "Vybhavi replies with a price and how long it will take."],
  ["Pay an advance", "She starts painting and shows you the progress."],
  ["Receive your artwork", "Pay the balance and it is sent to your door."],
];

const buttonClass =
  "touch-target inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full font-bold motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 active:scale-[0.98]";

export const HomePage: React.FC = () => {
  const { data, isLoading } = useProducts({ sort: "newest" });
  const { data: categories } = useCategories();
  const { data: settings } = useSettings();
  const products = data?.items ?? [];

  return (
    <div>
      {settings?.announcementBar && (
        <p className="bg-sun text-text text-center py-2 px-4 text-sm font-semibold">{settings.announcementBar}</p>
      )}

      <section className="relative bg-pink-deep text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 lg:py-16 grid md:grid-cols-2 items-center gap-10">
          <div className="space-y-6">
            <h1 className="text-5xl sm:text-6xl lg:text-8xl font-display font-extrabold text-current leading-[0.95]">
              Art that fills the room with colour
            </h1>
            <p className="text-lg max-w-md">
              Original paintings and custom artwork, made by hand by Vybhavi in Hyderabad.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/shop" className={`${buttonClass} bg-sun text-text`}>
                Shop paintings
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link to="/commissions/new" className={`${buttonClass} border-2 border-white text-white`}>
                Request custom art
              </Link>
            </div>
          </div>
          <HeroArt products={products.filter((p) => p.images.length > 0).slice(0, 3)} />
        </div>
        <PaintDrip className="text-pink-deep" />
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 space-y-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl sm:text-5xl">Fresh off the easel</h2>
          <Link
            to="/shop"
            className="touch-target flex-shrink-0 inline-flex items-center gap-1 font-bold text-pink-deep hover:underline"
          >
            See all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] rounded-2xl bg-pink/40 animate-pulse" />
            ))}
          </div>
        )}
        {!isLoading && products.length === 0 && (
          <p className="rounded-2xl bg-surface p-10 text-center text-text">
            New paintings are on their way. Until then, you can request one made just for you.
          </p>
        )}
        {products.length > 0 && (
          <div className="art-grid grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-6">
            {products.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {categories && categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 space-y-8">
          <h2 className="text-3xl sm:text-5xl">Find your kind of art</h2>
          <div className="flex flex-wrap gap-3 sm:gap-5">
            {categories.map((c, i) => (
              <Link
                key={c.id}
                to={`/shop?category=${encodeURIComponent(c.slug)}`}
                className={`group flex-1 basis-full sm:basis-64 min-h-28 sm:min-h-52 p-5 sm:p-6 rounded-2xl flex items-end justify-between gap-3 ${
                  TILE_COLOURS[i % TILE_COLOURS.length]
                }`}
              >
                <span className="min-w-0 break-words font-display text-2xl sm:text-3xl font-bold leading-tight">
                  {c.name}
                </span>
                <ArrowRight className="w-7 h-7 flex-shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1.5" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-16 sm:mt-24 bg-sun text-text">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
          <div className="max-w-2xl space-y-4">
            <h2 className="text-4xl sm:text-6xl font-extrabold">Your idea, painted by Vybhavi</h2>
            <p className="text-lg">A portrait, your home, a place you love. Asking for a price is free.</p>
          </div>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="flex lg:block gap-4">
                <span aria-hidden="true" className="w-10 flex-shrink-0 font-display text-5xl font-extrabold leading-none text-pink-deep">
                  {i + 1}
                </span>
                <div className="lg:pt-3">
                  <h3 className="text-xl">{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link to="/commissions/new" className={`${buttonClass} bg-text text-white`}>
            Start your request
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </div>
  );
};

// Back to front. A lone artwork takes the last, front place.
const PLACES = [
  "left-0 top-[4%] w-[46%] -rotate-6",
  "right-0 top-0 w-[46%] rotate-6",
  "left-[23%] top-[14%] w-[54%] -rotate-1",
];

/** The newest artworks, pinned over splashes of paint. */
const HeroArt: React.FC<{ products: Product[] }> = ({ products }) => (
  <div className="relative w-full max-w-sm md:max-w-none mx-auto aspect-square">
    <svg aria-hidden="true" viewBox="0 0 400 400" className="absolute inset-0 w-full h-full overflow-visible">
      <path
        className="paint-splash fill-blue-deep"
        d="M62 92c38-66 132-84 204-58s128 92 108 168-74 142-158 148S50 316 28 244 28 152 62 92Z"
      />
      <path
        className="paint-splash paint-splash-slow fill-sun"
        d="M236 214c44-30 112-22 136 22s4 106-44 128-116 12-134-32 4-92 42-118Z"
      />
      <circle className="fill-leaf" cx="52" cy="318" r="34" />
      <circle className="fill-pink" cx="352" cy="62" r="20" />
      <circle className="fill-sun" cx="22" cy="262" r="11" />
    </svg>
    {[...products].reverse().map((p, i) => (
      <Link
        key={p.id}
        to={`/shop/${p.slug}`}
        className={`absolute block aspect-[4/5] bg-white p-2 sm:p-3 rounded-lg shadow-art motion-safe:transition-transform duration-300 motion-safe:hover:scale-[1.04] ${
          PLACES[PLACES.length - products.length + i]
        }`}
      >
        <img src={sizedImage(p.images[0].url, 800)} alt={p.images[0].alt} className="w-full h-full object-cover rounded" />
      </Link>
    ))}
  </div>
);
