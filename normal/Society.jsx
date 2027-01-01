import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import club from './club.json';
import heroIllustration from './society-hero.webp';
import societyLogo from './sudo-logo.webp';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './society.css';

const themeKey = 'sudo-normal-theme';
const sectionLink = (section) => '#normal/' + section;

function Icon({ name }) {
  const paths = {
    arrow: <><path d="M4 12h15M13 6l6 6-6 6" /></>,
    down: <path d="m6 9 6 6 6-6" />,
    moon: <path d="M20.8 14.2A8.8 8.8 0 0 1 9.8 3.3 8.9 8.9 0 1 0 20.8 14.2Z" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" /></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    terminal: <path d="m4 6 5 5-5 5m7 1h9" />,
    campus: <path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h1m4 0h1m-6 4h1m4 0h1m-4 7v-4h2v4" />,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4m8-4v4M3 10h18m-13 5h2m4 0h2" /></>,
    workshop: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4m-4-11 2 2 4-4" /></>,
    flag: <path d="M5 21V4m0 1c5-5 9 3 14 0v10c-5 3-9-5-14 0" />,
    talk: <path d="M19 4H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2v4l5-4h7a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2ZM7 9h10m-10 3h6" />,
    project: <><path d="m12 3 9 5v8l-9 5-9-5V8l9-5Zm0 18v-9M3 8l9 4 9-4m-13-3 9 5" /></>,
    pin: <><path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
  };
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function Wordmark() {
  return <a className="society-wordmark" href="#normal" aria-label="SUDO society home">
    <img className="society-mark" src={societyLogo} alt="SUDO emblem" width="41" height="41" />
    <span>{club.society.name}<small>{club.society.affiliation}</small></span>
  </a>;
}

function initialTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* The theme can still be changed in this session. */ }
  return 'light';
}

function NavBar({ theme, onTheme }) {
  const [mobile, setMobile] = useState(false);
  const [explore, setExplore] = useState(false);
  const exploreArea = useRef(null);
  const exploreButton = useRef(null);
  const menuButton = useRef(null);

  useEffect(() => {
    const dismiss = (event) => {
      if (!exploreArea.current?.contains(event.target)) setExplore(false);
    };
    const escape = (event) => {
      if (event.key !== 'Escape') return;
      if (explore) {
        setExplore(false);
        exploreButton.current?.focus();
      } else if (mobile) {
        setMobile(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [explore, mobile]);

  const close = () => { setMobile(false); setExplore(false); };
  const links = [
    ['About', 'about', true], ['Events', 'events', true],
    ['Projects', 'projects', club.projects.length > 0], ['Team', 'team', club.team.length > 0]
  ];
  return <div className="society-navbar">
    <div className="society-frame society-navbar-inner">
      <Wordmark />
      <nav id="society-nav" className="society-nav" aria-label="Society navigation" data-open={mobile}>
        {links.map(([label, section, present]) => present ?
          <a key={section} href={sectionLink(section)} onClick={close}>{label}</a> :
          <span key={section} className="society-nav-pending" aria-disabled="true" title={label + ' will appear when published'}>{label}</span>)}
        <div className="society-explore" ref={exploreArea}>
          <button ref={exploreButton} type="button" className="society-nav-toggle" aria-expanded={explore}
            aria-controls="society-explore-links" onClick={() => setExplore(value => !value)}>Explore <Icon name="down" /></button>
          <div id="society-explore-links" className="society-explore-links" hidden={!explore}>
            <a href="#terminal" onClick={close}><Icon name="terminal" /> Terminal</a>
            <a href="#game" onClick={close}><Icon name="campus" /> 3D Campus</a>
          </div>
        </div>
      </nav>
      <div className="society-nav-actions">
        <button type="button" className="society-icon-button" onClick={onTheme}
          aria-label={theme === 'light' ? 'Use dark theme' : 'Use light theme'} title={theme === 'light' ? 'Use dark theme' : 'Use light theme'}>
          <Icon name={theme === 'light' ? 'moon' : 'sun'} />
        </button>
        <a className="society-button society-button-primary society-nav-join" href={sectionLink('join')} onClick={close}>Join</a>
        <button ref={menuButton} className="society-icon-button society-mobile-menu" type="button"
          aria-expanded={mobile} aria-controls="society-nav" aria-label={mobile ? 'Close navigation' : 'Open navigation'}
          onClick={() => { setMobile(value => !value); setExplore(false); }}><Icon name={mobile ? 'close' : 'menu'} /></button>
      </div>
    </div>
  </div>;
}

function ObjectArt({ kind }) {
  return <span className={'society-object society-object-' + kind} aria-hidden="true">
    <i /><b /><em />
  </span>;
}

function Hero() {
  return <section className="society-frame society-hero" id="normal/top" aria-labelledby="normal-title" tabIndex={-1}>
    <div className="society-hero-copy">
      <p className="society-kicker">STUDENT SOCIETY · {club.society.affiliation}</p>
      <h1 id="normal-title" tabIndex={-1}>{club.society.heroLead}<br />{club.society.heroMiddle}<br /><span>{club.society.heroEnd}</span></h1>
      <p className="society-intro">{club.society.description}</p>
      <div className="society-actions">
        <a className="society-button society-button-primary" href={sectionLink('join')}>Join SUDO <Icon name="arrow" /></a>
        <a className="society-button society-button-secondary" href={sectionLink('events')}>See Events</a>
      </div>
    </div>
    <div className="society-hero-art">
      <div className="society-art-orbit" aria-hidden="true" />
      <img className="society-hero-illustration" width="860" height="860" src={heroIllustration}
        alt="A green shield with a padlock, a small blue router, and a violet AI chip on a mint platform." />
    </div>
  </section>;
}

function About() {
  return <section className="society-section society-about" id="normal/about" aria-labelledby="society-about-heading" tabIndex={-1}>
    <div>
      <p className="society-kicker">ABOUT SUDO</p>
      <h2 id="society-about-heading">Our mission</h2>
      <p>{club.society.about}</p>
    </div>
    <dl className="society-values" aria-label="Our values">
      {club.values.map(({ title, description }) => <div key={title}>
        <dt>{title}</dt><dd>{description}</dd>
      </div>)}
    </dl>
  </section>;
}

function Activities() {
  return <section className="society-section" aria-labelledby="society-activities-heading">
    <div className="society-section-heading"><h2 id="society-activities-heading">What we do</h2></div>
    <ul className="society-activities">
      {club.activities.map(({ title, description, icon }) => <li key={title}>
        <span className="society-activity-icon"><Icon name={icon} /></span>
        <div><h3>{title}</h3><p>{description}</p></div>
      </li>)}
    </ul>
  </section>;
}

function FocusAreas() {
  return <section className="society-section" aria-labelledby="society-focus-heading">
    <div className="society-section-heading"><h2 id="society-focus-heading">Focus areas</h2></div>
    <div className="society-grid">
      {club.focusAreas.map(({ title, description, object, color }) => <article key={title} className="society-card society-focus-card">
        <div className={'society-focus-art society-tint-' + color}><ObjectArt kind={object} /></div>
        <div className="society-card-text"><h3>{title}</h3><p>{description}</p></div>
      </article>)}
    </div>
  </section>;
}

function EventCard({ event }) {
  return <article className="society-card society-event">
    <span className="society-activity-icon"><Icon name="calendar" /></span>
    <div>
      <h3>{event.title}</h3>
      {event.date && <p><time dateTime={event.date.iso}>{event.date.label}</time>{event.venue && ' · ' + event.venue}</p>}
      {event.description && <p>{event.description}</p>}
    </div>
    {event.registerUrl && <a className="society-button society-button-primary" href={event.registerUrl}>Register <Icon name="arrow" /></a>}
  </article>;
}

function Events() {
  const { next, past, emptyMessage } = club.events;
  return <section className="society-section" id="normal/events" aria-labelledby="society-events-heading" tabIndex={-1}>
    <div className="society-section-heading"><h2 id="society-events-heading">Events</h2></div>
    {next ? <EventCard event={next} /> : <div className="society-card society-event">
      <span className="society-activity-icon"><Icon name="calendar" /></span>
      <div><h3>Next event</h3><p>{emptyMessage}</p></div>
    </div>}
    {past.length > 0 && <div className="society-past"><h3>Past events</h3><div className="society-grid">
      {past.map(event => <EventCard event={event} key={event.id} />)}
    </div></div>}
  </section>;
}

function Directory({ section, title, entries }) {
  if (entries.length === 0) return null;
  const heading = 'society-' + section + '-heading';
  return <section className="society-section" id={'normal/' + section} aria-labelledby={heading} tabIndex={-1}>
    <div className="society-section-heading"><h2 id={heading}>{title}</h2></div>
    <div className="society-grid">
      {entries.map(entry => <article key={entry.id} className="society-card">
        {entry.image && <img className="society-directory-image" src={entry.image.src} alt={entry.image.alt} loading="lazy" />}
        <div className="society-card-text">
          <h3>{entry.title}</h3>
          {entry.role && <p>{entry.role}</p>}
          {entry.description && <p>{entry.description}</p>}
          {entry.url && entry.linkLabel && <a className="society-text-link" href={entry.url}>{entry.linkLabel} <Icon name="arrow" /></a>}
        </div>
      </article>)}
    </div>
  </section>;
}

function Join() {
  const [submitted, setSubmitted] = useState(false);
  const { email, socials } = club.contact;
  return <section className="society-section society-join" id="normal/join" aria-labelledby="society-join-heading" tabIndex={-1}>
    <div className="society-join-copy">
      <p className="society-kicker">MEMBERSHIP</p>
      <h2 id="society-join-heading">Join SUDO</h2>
      <p>{club.join.description}</p>
      <div className="society-contact">
        <Icon name="pin" />
        <div><strong>{club.society.affiliation}</strong><p>{club.society.institute}</p></div>
      </div>
      {(email || socials.length > 0) && <div className="society-contact-links">
        {email && <a className="society-text-link" href={'mailto:' + email}>{email}</a>}
        {socials.map(({ name, url }) => <a className="society-text-link" key={name} href={url}>{name} <Icon name="arrow" /></a>)}
      </div>}
    </div>
    <form className="society-card society-join-form" aria-label="Join SUDO demo" aria-describedby="society-form-note"
      onChange={() => setSubmitted(false)}
      onSubmit={event => { event.preventDefault(); event.currentTarget.reset(); setSubmitted(true); }}>
      <label htmlFor="society-name">Name</label><input id="society-name" autoComplete="off" required maxLength={100} />
      <label htmlFor="society-email">Email</label><input id="society-email" type="email" autoComplete="off" required maxLength={254} />
      <label htmlFor="society-interest">Interest</label>
      <select id="society-interest" required defaultValue="">
        <option value="" disabled>Select an interest</option>
        {club.focusAreas.map(({ title }) => <option key={title}>{title}</option>)}
        <option>General membership</option>
      </select>
      <p id="society-form-note">{club.join.demoNotice}</p>
      <button className="society-button society-button-primary" type="submit">Submit demo <Icon name="arrow" /></button>
      {submitted && <p className="society-form-ok" role="status">{club.join.confirmation}</p>}
    </form>
  </section>;
}

function SocietyFooter() {
  return <div className="society-footer" role="contentinfo">
    <div className="society-frame society-footer-inner">
      <Wordmark />
      <p>Cyber Security Society of {club.society.affiliation}</p>
      <div className="society-policies">
        <details><summary>Code of Conduct</summary><p>{club.footer.conduct}</p></details>
        <details><summary>Privacy</summary><p>{club.footer.privacy}</p></details>
      </div>
    </div>
  </div>;
}

function Society({ section, focus }) {
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    const title = document.getElementById('normal-title');
    if (section) {
      const target = document.getElementById('normal/' + section);
      target?.scrollIntoView();
      if (focus) target?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      if (focus) title?.focus({ preventScroll: true });
    }
  }, [section, focus]);
  function changeTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try { localStorage.setItem(themeKey, next); } catch { /* Session-only theme. */ }
  }
  return <div className="society" data-theme={theme}>
    <a className="society-skip" href={sectionLink('top')}>Skip to content</a>
    <NavBar theme={theme} onTheme={changeTheme} />
    <Hero />
    <div className="society-frame society-sections">
      <About />
      <Activities />
      <FocusAreas />
      <Events />
      <Directory section="projects" title="Projects" entries={club.projects} />
      <Directory section="achievements" title="Achievements" entries={club.achievements} />
      <Directory section="team" title="Team" entries={club.team} />
      <Directory section="gallery" title="Gallery" entries={club.gallery} />
      <Join />
    </div>
    <SocietyFooter />
  </div>;
}

let root;
export function mountNormal(container, section, focus) {
  root ??= createRoot(container);
  root.render(<Society section={section} focus={focus} />);
}
export function unmountNormal() {
  root?.unmount();
  root = undefined;
}
