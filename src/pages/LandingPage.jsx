import React, { useEffect, useMemo, useState } from 'react';
import { Heart, Sparkles, Calendar, Image, Mic, Dices, ArrowRight, Quote, ChevronDown, Star, Wand2, X, Clock3, Orbit, BookHeart, MoveUpRight } from 'lucide-react';
import { useCouple } from '../context/CoupleContext';
import { WordSphere } from '../components/WordSphere';

const nextMonthiversary = (dateString, now) => {
  const source = new Date(`${dateString || '2023-02-14'}T12:00:00`);
  const day = source.getDate();
  let next = new Date(now.getFullYear(), now.getMonth(), Math.min(day, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()), 12);
  if (next < now) {
    const month = next.getMonth() + 1;
    next = new Date(next.getFullYear(), month, Math.min(day, new Date(next.getFullYear(), month + 1, 0).getDate()), 12);
  }
  return next;
};

const monthsSince = (dateString, now) => {
  const start = new Date(`${dateString || '2023-02-14'}T12:00:00`);
  let value = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
  if (now.getDate() < start.getDate()) value -= 1;
  return Math.max(0, value);
};

export const LandingPage = ({ setActiveTab }) => {
  const { memories, coupleSettings, voiceNotes } = useCouple();
  const [now, setNow] = useState(new Date());
  const [counter, setCounter] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [surprise, setSurprise] = useState(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const tick = () => {
      const current = new Date();
      setNow(current);
      const start = new Date(`${coupleSettings.anniversary_date || '2023-02-14'}T12:00:00`);
      const diff = Math.max(0, current - start);
      setCounter({ days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) % 24, minutes: Math.floor(diff / 60000) % 60, seconds: Math.floor(diff / 1000) % 60 });
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [coupleSettings.anniversary_date]);

  const next = useMemo(() => nextMonthiversary(coupleSettings.anniversary_date, now), [coupleSettings.anniversary_date, now]);
  const daysUntil = Math.max(0, Math.ceil((next - now) / 86400000));
  const today = next.toDateString() === now.toDateString();
  const months = monthsSince(coupleSettings.anniversary_date, now);
  const names = `${coupleSettings.his_name || 'Alex'} & ${coupleSettings.her_name || 'Maya'}`;
  const featured = memories.find((item) => item.is_featured) || memories[0];
  const navigate = (tab) => { setActiveTab(tab); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const surprises = [
    { kind: 'memory', title: 'A little memory', text: 'Go look at a moment you two decided was worth keeping.', tab: 'memories', icon: Image },
    { kind: 'activity', title: 'Date night idea', text: 'Let tonight be a little less planned and a little more yours.', tab: 'activities', icon: Dices },
    { kind: 'voice', title: 'Hear a familiar voice', text: 'There might be a little piece of you waiting in Voice of Us.', tab: 'voicenotes', icon: Mic },
    { kind: 'journal', title: 'Open the pages', text: 'Somewhere in your story, there is a sentence worth reading again.', tab: 'journal', icon: BookHeart },
  ];
  const openSurprise = () => setSurprise(surprises[Math.floor(Math.random() * surprises.length)]);
  const doors = [
    { tab: 'memories', icon: Image, index: '01', title: 'The Archive', subtitle: 'Hall of Memories', text: 'A living gallery of the moments that became your story.', accent: 'amber' },
    { tab: 'journal', icon: BookHeart, index: '02', title: 'The Pages', subtitle: 'Your Journal', text: 'Thoughts, letters and little things worth saying.', accent: 'rose' },
    { tab: 'timecapsule', icon: Clock3, index: '03', title: 'The Future', subtitle: 'Time Capsule', text: 'Messages and moments waiting for the right time.', accent: 'blue' },
    { tab: 'openwhen', icon: Heart, index: '04', title: 'The Keepsakes', subtitle: 'Open When…', text: 'A note for every kind of day, sealed with care.', accent: 'violet' },
    { tab: 'activities', icon: Dices, index: '05', title: 'The Unknown', subtitle: 'Date Generator', text: 'A fresh idea for the next chapter you make together.', accent: 'gold' },
    { tab: 'voicenotes', icon: Mic, index: '06', title: 'The Sound', subtitle: 'Voice of Us', text: 'Little recordings that make distance feel smaller.', accent: 'rose' },
  ];

  return <div className="sanctuary-page">
    {surprise && (() => { const Icon = surprise.icon; return <div className="fixed inset-0 z-[80] flex items-center justify-center p-5 bg-black/80 backdrop-blur-xl" onClick={() => setSurprise(null)}><div onClick={e => e.stopPropagation()} className="sanctuary-modal"><button onClick={() => setSurprise(null)} className="sanctuary-modal-close" aria-label="Close"><X /></button><div className="sanctuary-kicker">A message from your universe</div><div className="sanctuary-modal-icon"><Icon /></div><h2>{surprise.title}</h2><p>{surprise.text}</p><button className="sanctuary-button" onClick={() => { setSurprise(null); navigate(surprise.tab); }}>Step inside <ArrowRight size={16}/></button></div></div>; })()}

    <section className="sanctuary-hero" onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); setPointer({ x: ((e.clientX-r.left)/r.width-.5)*2, y: ((e.clientY-r.top)/r.height-.5)*2 }); }} onPointerLeave={() => setPointer({ x: 0, y: 0 })}>
      <div className="hero-grain" />
      <div className="hero-stars" />
      <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
      <div className="hero-architecture" style={{ '--px': pointer.x, '--py': pointer.y }}>
        <div className="arch-halo" />
        <div className="arch-back arch-back-one" /><div className="arch-back arch-back-two" />
        <div className="arch-pillar pillar-left" /><div className="arch-pillar pillar-right" />
        <div className="arch-floor" />
        <div className="arch-light" />
        <div className="hero-memory-frame">
          {featured?.media_url ? <img src={featured.media_url} alt={featured.title || 'Featured memory'} /> : <div className="memory-placeholder"><Heart /></div>}
          <div className="memory-frame-caption"><span>THE FIRST CHAPTER</span><b>{featured?.title || 'A story still unfolding'}</b></div>
        </div>
        <div className="hero-floating-orb orb-left" /><div className="hero-floating-orb orb-right" />
      </div>
      <div className="hero-copy">
        <div className="hero-eyebrow"><span className="eyebrow-line" />A PRIVATE UNIVERSE FOR TWO<span className="eyebrow-line" /></div>
        <p className="hero-names">{names}</p>
        <h1><span>4EVER</span><em>URS</em></h1>
        <p className="hero-description">Some stories deserve more than a place in memory.<br className="hidden sm:block"/> They deserve a world of their own.</p>
        <button className="hero-enter" onClick={() => document.getElementById('our-story')?.scrollIntoView({ behavior: 'smooth' })}><span>ENTER YOUR WORLD</span><span className="enter-arrow"><ChevronDown size={16}/></span></button>
      </div>
      <div className="hero-side-note"><span>EST.</span><b>{new Date(coupleSettings.anniversary_date || '2023-02-14').getFullYear()}</b><i /></div>
      <div className="hero-bottom-note"><span>SCROLL TO EXPLORE</span><span className="scroll-track"><i /></span></div>
    </section>

    <section id="our-story" className="story-section sanctuary-section">
      <div className="section-heading"><span className="sanctuary-kicker">A MEASURE OF FOREVER</span><h2>Time moves.<br/><em>Some things stay.</em></h2><p>Every second since the beginning, held here.</p></div>
      <div className="timepiece-panel">
        <div className="timepiece-top"><span><Orbit size={14}/> YOUR STORY IN MOTION</span><span>LIVE COUNTER <i/></span></div>
        <div className="timepiece-grid">{Object.entries(counter).map(([unit, value]) => <div className="timepiece-unit" key={unit}><strong>{String(value).padStart(2,'0')}</strong><span>{unit}</span></div>)}</div>
        <div className="timepiece-bottom"><span>AND COUNTING, ALWAYS</span><span>{months.toLocaleString()} MONTHS TOGETHER</span></div>
      </div>
      <div className="anniversary-strip"><div className="anniversary-icon"><Calendar/></div><div className="anniversary-copy"><span className="sanctuary-kicker">THE NEXT LITTLE MILESTONE</span><h3>{today ? `Today is yours, ${names}.` : `${daysUntil} days until another little celebration.`}</h3><p>Drawn from the anniversary date in your Couple Settings.</p></div><div className="anniversary-count"><strong>{months}</strong><span>MONTHS</span></div></div>
    </section>

    <section className="world-section sanctuary-section">
      <div className="world-heading"><div><span className="sanctuary-kicker">SIX ROOMS. ONE STORY.</span><h2>Choose where<br/><em>to wander.</em></h2></div><button className="surprise-link" onClick={openSurprise}><Wand2 size={16}/> SURPRISE ME <Sparkles size={14}/></button></div>
      <div className="world-grid">{doors.map(({ tab, icon: Icon, index, title, subtitle, text, accent }) => <button key={tab} className={`world-card world-${accent}`} onClick={() => navigate(tab)}><span className="world-card-number">{index} / 06</span><span className="world-card-icon"><Icon size={21}/></span><span className="world-card-title">{title}</span><span className="world-card-subtitle">{subtitle}</span><span className="world-card-description">{text}</span><span className="world-card-enter">ENTER ROOM <MoveUpRight size={14}/></span><span className="world-card-orb"/></button>)}</div>
    </section>

    <section className="featured-section sanctuary-section">
      <div className="featured-image">{featured?.media_url ? <img src={featured.media_url} alt={featured.title || 'A favorite memory'}/> : <div className="featured-empty"><Heart size={40}/><span>YOUR STORY, IN FRAMES</span></div>}<div className="featured-image-label">A MOMENT PRESERVED <span>✦</span></div></div>
      <div className="featured-copy"><span className="sanctuary-kicker">FROM THE ARCHIVE</span><h2>{featured?.title || 'The little things become the whole story.'}</h2><p>{featured?.description || 'Every memory gets a place here, because the small things become the big story.'}</p><button className="text-link" onClick={() => navigate('memories')}>EXPLORE THE ARCHIVE <ArrowRight size={16}/></button></div>
    </section>

    <section className="daily-note-section"><div className="note-ornament">✳</div><span className="sanctuary-kicker">A THOUGHT TO KEEP</span><Quote className="note-quote-icon"/><p>“{coupleSettings.daily_love_note || 'Distance means so little when someone means so much.'}”</p><span className="note-signature">FOREVER, IN EVERY FORM</span>{voiceNotes.length > 0 && <span className="note-count">{voiceNotes.length} voice note{voiceNotes.length === 1 ? '' : 's'} in your collection</span>}</section>
  </div>;
};
