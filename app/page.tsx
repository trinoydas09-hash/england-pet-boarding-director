export const metadata = { alternates: { canonical: "/" } };

import Image from "next/image";
import HeroVideo from "./components/hero-video";
import { AdSlot } from "./components/ad-slot";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bone,
  CalendarDays,
  ChevronDown,
  Dog,
  Heart,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Star,
  Users
} from "lucide-react";

const locations = [
  { name: "London", detail: "Greater London" },
  { name: "Manchester", detail: "Greater Manchester" },
  { name: "Birmingham", detail: "West Midlands" },
  { name: "Bristol", detail: "South West England" },
  { name: "Leeds", detail: "West Yorkshire" },
  { name: "Liverpool", detail: "Merseyside" },
  { name: "Nottingham", detail: "East Midlands" },
  { name: "Newcastle", detail: "North East England" }
];

const categories = [
  {
    title: "Dog boarding",
    copy: "Comfortable stays and caring homes for your dog.",
    tone: "sage",
    image: "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=1000&q=82",
    alt: "Friendly dog relaxing in a bright, comfortable home"
  },
  {
    title: "Cat boarding",
    copy: "Explore welcoming places for your feline friend.",
    tone: "peach",
    image: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1000&q=82",
    alt: "Cat photographed in soft natural light"
  },
  {
    title: "Home boarding",
    copy: "A home-from-home setting while you are away.",
    tone: "blue",
    image: "https://images.unsplash.com/photo-1551717743-49959800b1f6?auto=format&fit=crop&w=1000&q=82",
    alt: "Dog enjoying time outdoors with a person"
  }
];

const featuredExamples = [
  {
    name: "Example Dog Boarding",
    location: "Bristol, Bristol",
    service: "Home boarding",
    slug: "sample-dog-boarding-bristol",
    image: "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=1100&q=82",
    alt: "Golden retriever portrait used as illustrative demo photography"
  },
  {
    name: "Example Cat Boarding",
    location: "Manchester, Greater Manchester",
    service: "Cattery",
    slug: "sample-cat-boarding-manchester",
    image: "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1100&q=82",
    alt: "Relaxed cat portrait used as illustrative demo photography"
  },
  {
    name: "Example Dog Kennels",
    location: "Leeds, West Yorkshire",
    service: "Kennels",
    slug: "sample-dog-kennels-leeds",
    image: "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=1100&q=82",
    alt: "Happy dog outdoors used as illustrative demo photography"
  }
];

const siteStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "PawStay",
  url: "https://england-pet-boarding-directory.vercel.app",
  inLanguage: "en-GB",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://england-pet-boarding-directory.vercel.app/search?location={search_term_string}",
    "query-input": "required name=search_term_string"
  }
};

export default function HomePage() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(siteStructuredData).replace(/</g, "\\u003c") }}
      />
      <section className="hero hero-cinematic">
        <HeroVideo />
        <div className="hero-video-overlay" aria-hidden="true" />
      <div className="announcement">
        <span className="announcement-dot" />
        A better way to find pet care across England
        <ArrowUpRight size={14} />
      </div>

      <header className="site-header">
        <Link className="brand" href="/" aria-label="PawStay home">
          <span className="brand-mark"><Heart size={19} fill="currentColor" /></span>
          <span>pawstay<span className="brand-period">.</span></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/search">Find Boarding</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/about">About Us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy Policy</Link>
        </nav>
        <div className="header-actions">
          <Link className="owner-link" href="/for-businesses">List your business <ArrowUpRight size={14} /></Link>
          <a className="header-cta" href="#search">Find a stay <ArrowRight size={15} /></a>
          <details className="mobile-nav">
            <summary aria-label="Open navigation menu"><Menu size={22} /><span>Menu</span></summary>
            <nav aria-label="Mobile navigation">
              <Link className="mobile-business-link" href="/for-businesses">List your business <ArrowUpRight size={14} /></Link>
              <Link href="/">Home</Link>
              <Link href="/search">Find Boarding</Link>
              <Link href="/blog">Blog</Link>
              <Link href="/about">About Us</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/privacy">Privacy Policy</Link>
            </nav>
          </details>
        </div>
      </header>

        <div className="hero-copy">
          <div className="eyebrow"><span /> PET CARE, MADE MORE PERSONAL</div>
          <h1>Good stays.<br /><em>Happy paws.</em></h1>
          <p className="hero-description">
            Find a place where your pet feels at home. Explore boarding options
            and connect with pet care providers across England.
          </p>

          <form className="search-card" id="search" action="/search">
            <label className="search-field">
              <span className="field-icon"><MapPin size={18} /></span>
              <span className="field-content">
                <span className="field-label">WHERE</span>
                <input name="location" placeholder="Town, city or postcode" aria-label="Town, city or postcode" />
              </span>
            </label>
            <span className="search-divider" />
            <label className="search-field pet-field">
              <span className="field-icon"><Dog size={19} /></span>
              <span className="field-content">
                <span className="field-label">WHO&apos;S COMING?</span>
                <select name="pet" aria-label="Choose your pet" defaultValue="Dogs">
                  <option>Dogs</option>
                  <option>Cats</option>
                  <option>Other pets</option>
                </select>
              </span>
              <ChevronDown className="select-chevron" size={15} />
            </label>
            <button className="search-button" type="submit"><Search size={18} /><span>Search stays</span></button>
          </form>
          <div className="hero-note"><ShieldCheck size={15} /> Explore providers and make your own informed choice.</div>
        </div>

        <div className="hero-video-credit">Footage by Anna Bondarenko · <a href="https://www.pexels.com/video/dogs-playing-in-house-garden-11920071/" target="_blank" rel="noreferrer">Pexels</a></div>
        <div className="hero-side-note">MADE FOR PET PEOPLE <span>—</span> ALL ACROSS ENGLAND</div>
      </section>

      <section className="trust-strip" aria-label="PawStay values">
        <div><Heart size={18} /><span>Pets come first</span></div>
        <div><MapPin size={18} /><span>Explore across England</span></div>
        <div><Users size={18} /><span>Connect with providers</span></div>
        <div><ShieldCheck size={18} /><span>Make informed choices</span></div>
      </section>

      <section className="section explore-section" id="explore">
        <div className="section-heading">
          <div><div className="eyebrow">FIND THEIR HAPPY PLACE</div><h2>Care for every kind<br />of <em>companion.</em></h2></div>
          <p>Whether it is a weekend away or a longer trip, start by exploring the type of stay that suits your pet.</p>
        </div>
        <div className="category-grid">
          {categories.map((category, index) => (
            <Link className="category-card" href={category.title === "Home boarding" ? "/search?service=home%20boarding" : category.title === "Dog boarding" ? "/search?pet=dogs" : "/search?pet=cats"} key={category.title}>
              <div className={`category-illustration category-photo ${category.tone}`}>
                <Image
                  src={category.image}
                  alt={category.alt}
                  fill
                  sizes="(max-width: 760px) 100vw, 31vw"
                  quality={80}
                  className="category-photo-image"
                />
                <span className="category-number">0{index + 1}</span>
              </div>
              <div className="category-info"><div><h3>{category.title}</h3><p>{category.copy}</p></div><span className="round-arrow"><ArrowUpRight size={18} /></span></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section featured-section" aria-labelledby="featured-heading">
        <div className="section-heading">
          <div><div className="eyebrow">A FIRST LOOK AT PAWSTAY</div><h2 id="featured-heading">A few places to<br /><em>get inspired.</em></h2></div>
          <p>Preview how pet boarding providers will be presented. These are demonstration listings with illustrative photography, not real businesses.</p>
        </div>
        <div className="featured-grid">
          {featuredExamples.map((example) => (
            <article className="featured-card" key={example.slug}>
              <Link href={`/providers/${example.slug}`} className="featured-image">
                <Image src={example.image} alt={example.alt} fill sizes="(max-width: 760px) 100vw, 31vw" quality={80} />
                <span className="demo-photo-label">DEMO EXAMPLE</span>
              </Link>
              <div className="featured-card-content">
                <span className="featured-location"><MapPin size={13} /> {example.location}</span>
                <h3><Link href={`/providers/${example.slug}`}>{example.name}</Link></h3>
                <div className="featured-card-bottom"><span>{example.service}</span><Link href={`/providers/${example.slug}`} aria-label={`View ${example.name} example profile`}><ArrowUpRight size={17} /></Link></div>
                <p className="featured-disclaimer">Illustrative photo · Fictional demo listing</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <AdSlot placement="home_between_sections" />

      <section className="lifestyle-section" aria-labelledby="lifestyle-heading">
        <div className="lifestyle-copy">
          <div className="eyebrow light">MORE THAN A PLACE TO STAY</div>
          <h2 id="lifestyle-heading">Peace of mind<br />for <em>pet people.</em></h2>
          <p>Finding care is personal. PawStay helps you discover options, explore provider information and make a choice that feels right for you and your companion.</p>
          <div className="lifestyle-points">
            <span><Heart size={16} /> Put your pet first</span>
            <span><ShieldCheck size={16} /> Review details before you enquire</span>
            <span><Users size={16} /> Connect directly with providers</span>
          </div>
        </div>
        <div className="lifestyle-photos">
          <div className="lifestyle-main-photo">
            <Image src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1300&q=82" alt="Dogs enjoying a relaxed walk together outdoors" fill sizes="(max-width: 760px) 100vw, 48vw" quality={82} />
          </div>
          <div className="lifestyle-inset-photo">
            <Image src="https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=700&q=82" alt="Calm cat in a comfortable home setting" fill sizes="(max-width: 760px) 42vw, 18vw" quality={80} />
          </div>
          <span className="lifestyle-photo-note">HAPPY PETS. THOUGHTFUL CARE.</span>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-inner">
          <div className="how-intro"><div className="eyebrow light">SIMPLE BY DESIGN</div><h2>Finding the right<br />stay should feel <em>easy.</em></h2><p>A clear starting point for discovering pet boarding services and getting in touch with the people behind them.</p><a className="light-link" href="#search">Start exploring <ArrowRight size={16} /></a></div>
          <div className="steps">
            <div className="step"><span className="step-icon"><Search size={21} /></span><span className="step-number">01</span><h3>Search your area</h3><p>Choose a location and the kind of pet care you are looking for.</p></div>
            <div className="step"><span className="step-icon"><Star size={21} /></span><span className="step-number">02</span><h3>Explore providers</h3><p>Compare available information, services and provider details.</p></div>
            <div className="step"><span className="step-icon"><CalendarDays size={21} /></span><span className="step-number">03</span><h3>Connect directly</h3><p>Contact a provider to ask questions and discuss your pet&apos;s stay.</p></div>
          </div>
        </div>
      </section>

      <section className="section locations-section" id="locations">
        <div className="section-heading location-heading">
          <div><div className="eyebrow">A LITTLE CLOSER TO HOME</div><h2>Explore pet care<br />around <em>England.</em></h2></div>
          <p>Start with a popular destination or search for a town closer to you. We are building a directory designed to cover the whole country.</p>
        </div>
        <div className="location-grid">
          {locations.map((location, index) => <Link href={`/search?location=${encodeURIComponent(location.name)}`} className="location-item" key={location.name}><span className="location-index">0{index + 1}</span><span><b>{location.name}</b><small>{location.detail}</small></span><ArrowUpRight size={17} /></Link>)}
        </div>
        <p className="location-footnote">Location links are discovery starting points. Provider listings and coverage will be added as the directory grows.</p>
      </section>

      <section className="owner-banner">
        <div className="owner-icon"><Bone size={27} /></div>
        <div className="owner-copy"><span className="eyebrow light">FOR PET BOARDING BUSINESSES</span><h2>Good people deserve<br />to be <em>found.</em></h2><p>Help pet owners discover your boarding service. Get ready to grow your visibility with PawStay.</p></div>
        <Link className="owner-button" href="/for-businesses">List your business <ArrowUpRight size={17} /></Link>
        <div className="banner-decoration">✳</div>
      </section>

      <footer className="footer">
        <div className="footer-top"><Link className="brand footer-brand" href="/"><span className="brand-mark"><Heart size={18} fill="currentColor" /></span><span>pawstay<span className="brand-period">.</span></span></Link><p>A more thoughtful way to discover pet boarding across England.</p><a className="back-top" href="#">Back to top ↑</a></div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} PawStay. All rights reserved.</span><span>Built with pets in mind <Heart size={13} fill="currentColor" /></span><span className="footer-links"><Link href="/blog">Blog</Link><Link href="/about">About Us</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy Policy</Link></span></div>
      </footer>
    </main>
  );
}