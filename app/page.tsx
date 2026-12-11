import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bone,
  CalendarDays,
  Cat,
  ChevronDown,
  Dog,
  Heart,
  House,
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
    icon: Dog,
    title: "Dog boarding",
    copy: "Comfortable stays and caring homes for your dog.",
    tone: "sage"
  },
  {
    icon: Cat,
    title: "Cat boarding",
    copy: "Explore welcoming places for your feline friend.",
    tone: "peach"
  },
  {
    icon: House,
    title: "Home boarding",
    copy: "A home-from-home setting while you are away.",
    tone: "blue"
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
          <a href="#explore">Explore stays</a>
          <a href="#how-it-works">How it works</a>
          <a href="#locations">Locations</a>
        </nav>
        <div className="header-actions">
          <Link className="owner-link" href="/for-businesses">List your business <ArrowUpRight size={14} /></Link>
          <a className="header-cta" href="#search">Find a stay <ArrowRight size={15} /></a>
          <button className="mobile-menu" aria-label="Open menu"><Menu size={22} /></button>
        </div>
      </header>

      <section className="hero">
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

        <div className="hero-art" aria-label="Illustration of a relaxed dog at home">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-sun" />
          <div className="art-plant"><i /><i /><i /><b /></div>
          <div className="art-frame"><div className="frame-landscape"><span /></div></div>
          <div className="art-sofa">
            <div className="sofa-back" />
            <div className="sofa-seat" />
            <div className="sofa-arm left" />
            <div className="sofa-arm right" />
            <div className="sofa-leg left" />
            <div className="sofa-leg right" />
          </div>
          <div className="art-dog">
            <div className="dog-body" />
            <div className="dog-neck" />
            <div className="dog-head">
              <i className="dog-ear left" /><i className="dog-ear right" />
              <i className="dog-eye left" /><i className="dog-eye right" />
              <i className="dog-nose" /><i className="dog-muzzle" />
            </div>
            <div className="dog-tail" />
            <div className="dog-paw paw-one" /><div className="dog-paw paw-two" />
          </div>
          <div className="art-cushion" />
          <div className="art-spark spark-one">✳</div>
          <div className="art-spark spark-two">✦</div>
          <div className="art-caption"><span className="caption-heart"><Heart size={14} fill="currentColor" /></span><span><b>Care that feels like home</b><small>Every pet deserves a happy stay</small></span></div>
          <div className="art-ground" />
        </div>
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
          {categories.map((category, index) => {
            const Icon = category.icon;
            return (
              <Link className="category-card" href={category.title === "Home boarding" ? "/search?service=home%20boarding" : category.title === "Dog boarding" ? "/search?pet=dogs" : "/search?pet=cats"} key={category.title}>
                <div className={`category-illustration ${category.tone}`}><Icon size={42} strokeWidth={1.35} /><span className="category-number">0{index + 1}</span></div>
                <div className="category-info"><div><h3>{category.title}</h3><p>{category.copy}</p></div><span className="round-arrow"><ArrowUpRight size={18} /></span></div>
              </Link>
            );
          })}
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
        <div className="footer-bottom"><span>© {new Date().getFullYear()} PawStay. All rights reserved.</span><span>Built with pets in mind <Heart size={13} fill="currentColor" /></span><span className="footer-links"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link></span></div>
      </footer>
    </main>
  );
}