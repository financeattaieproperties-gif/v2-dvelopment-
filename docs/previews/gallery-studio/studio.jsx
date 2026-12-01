import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Images, Maximize2, Monitor, Smartphone, X } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectFade } from 'swiper/modules';
import gsap from 'gsap';
import 'swiper/css';
import 'swiper/css/effect-fade';
import './studio.css';
import logo from '../../../public/logo.png?inline';
import exterior from './photos/exterior.jpg?inline';
import living from './photos/living.jpg?inline';
import kitchen from './photos/kitchen.jpg?inline';
import bedroom from './photos/bedroom.jpg?inline';

const photos = [
  { image: exterior, en: 'Exterior', da: 'نمای بیرونی' },
  { image: living, en: 'Living room', da: 'اتاق نشیمن' },
  { image: kitchen, en: 'Kitchen', da: 'آشپزخانه' },
  { image: bedroom, en: 'Bedroom', da: 'اتاق خواب' },
];
const variants = [
  { id: 'panorama', en: 'Panorama', da: 'پانوراما', fit: ['Immersive hero', 'نمای فراگیر'], description: ['An edge-to-edge photograph gives the listing a strong first impression.', 'تصویر تمام‌عرض، ملک را در نگاه اول برجسته می‌سازد.'] },
  { id: 'filmstrip', en: 'Filmstrip', da: 'نوار تصاویر', fit: ['Swipe-first browsing', 'مرور با کشیدن'], description: ['The next frame stays in view, inviting buyers to keep swiping.', 'بخشی از تصویر بعدی دیده می‌شود تا مرور تصاویر آسان باشد.'] },
  { id: 'room-index', en: 'Room Index', da: 'فهرست اتاق‌ها', fit: ['Direct room selection', 'انتخاب مستقیم اتاق'], description: ['Jump straight to the space you came to see.', 'مستقیم به فضای مورد نظر بروید.'] },
];
const hashVariant = () => Math.max(0, variants.findIndex(({ id }) => '#' + id === location.hash));

function Studio() {
  const [variant, setVariant] = useState(hashVariant);
  const [active, setActive] = useState(0);
  const [phone, setPhone] = useState(false);
  const [dari, setDari] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const reduced = useReducedMotion();
  const swiper = useRef(null);
  const photoCaption = useRef(null);
  const dialog = useRef(null);
  const expandButton = useRef(null);
  const variantInfo = variants[variant];
  const language = dari ? 'da' : 'en';
  const tr = (en, da) => dari ? da : en;
  const project = tr('The Courtyard Residence', 'اقامتگاه حویلی');
  const position = `${active + 1} / ${photos.length}`;

  useEffect(() => {
    document.documentElement.lang = dari ? 'fa-AF' : 'en';
    document.documentElement.dir = dari ? 'rtl' : 'ltr';
  }, [dari]);

  useEffect(() => {
    const onHashChange = () => setVariant(hashVariant());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useLayoutEffect(() => {
    if (!photoCaption.current || variant !== 0 || reduced) return;
    const animation = gsap.fromTo(photoCaption.current, { opacity: 0, y: 14 }, {
      opacity: 1, y: 0, duration: 0.42, ease: 'power2.out', clearProps: 'opacity,transform',
    });
    return () => animation.revert();
  }, [active, variant, reduced]);

  useEffect(() => {
    if (expanded && !dialog.current.open) dialog.current.showModal();
  }, [expanded]);

  function selectVariant(index) {
    history.replaceState(null, '', '#' + variants[index].id);
    setVariant(index);
  }

  function goTo(index) {
    const selected = Math.min(photos.length - 1, Math.max(0, index));
    setActive(selected);
    swiper.current?.slideTo(selected);
  }

  function onArrows(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    goTo(active + ((event.key === 'ArrowRight') !== dari ? 1 : -1));
  }

  function controls() {
    return (
      <div className="controls" role="group" aria-label={tr('Photo navigation', 'پیمایش تصاویر')}>
        <button type="button" className="icon-button" disabled={active === 0} aria-label={tr('Previous photo', 'تصویر قبلی')} onClick={() => goTo(active - 1)}><ArrowLeft /></button>
        <span className="position" dir="ltr">{position}</span>
        <button type="button" className="icon-button" disabled={active === photos.length - 1} aria-label={tr('Next photo', 'تصویر بعدی')} onClick={() => goTo(active + 1)}><ArrowRight /></button>
      </div>
    );
  }

  return (
    <main className="studio">
      <header className="masthead">
        <div className="brand"><img src={logo} alt="" /><span>Attaie<span className="brand-sub">Properties</span></span></div>
        <button className="language" onClick={() => setDari(!dari)} type="button" lang={dari ? 'en' : 'fa-AF'}>{dari ? 'English' : 'دری'}</button>
      </header>
      <div className="intro">
        <h1>{tr('Property Gallery Studio', 'استودیوی تصاویر ملک')}</h1>
        <p>{tr('Compare three ways to explore the same property.', 'سه روش مرور تصاویر یک ملک را مقایسه کنید.')}</p>
      </div>
      <div className="toolbar">
        <div className="variants" role="group" aria-label={tr('Gallery design', 'طرح گالری')}>
          {variants.map((item, index) => <button type="button" key={item.id} aria-pressed={variant === index} onClick={() => selectVariant(index)}>{item[language]}</button>)}
        </div>
        <div className="viewport-toggle" role="group" aria-label={tr('Preview size', 'اندازهٔ پیش‌نمایش')}>
          <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor />{tr('Desktop', 'دسکتاپ')}</button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone />{tr('Phone', 'موبایل')}</button>
        </div>
      </div>
      <div className={`preview ${phone ? 'phone-preview' : ''}`}>
        <section className={`gallery ${variantInfo.id}`} aria-label={tr('Property photo gallery', 'گالری تصاویر ملک')} onKeyDown={onArrows}>
          <header className="listing">
            <div><p>{tr('Kabul · Demo listing', 'کابل · آگهی آزمایشی')}</p><h2>{project}</h2></div>
            <span className="photo-total"><Images />{tr('4 photos', '۴ تصویر')}</span>
          </header>
          <div className="gallery-layout">
            {variant === 2 && (
              <div className="index" role="group" aria-label={tr('Choose a room', 'انتخاب اتاق')}>
                {photos.map((photo, index) => (
                  <button key={photo.en} type="button" aria-pressed={active === index} onClick={() => goTo(index)}>
                    <img src={photo.image} alt="" /><span>{photo[language]}</span><span className="index-number" dir="ltr" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    {active === index && <motion.span className="index-indicator" layoutId="room-selection" transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 33 }} />}
                  </button>
                ))}
              </div>
            )}
            <div className="media">
              <Swiper
                key={`${variant}-${language}`}
                dir={dari ? 'rtl' : 'ltr'}
                modules={variant === 0 ? [EffectFade] : []}
                effect={variant === 0 ? 'fade' : 'slide'}
                fadeEffect={{ crossFade: true }}
                slidesPerView={variant === 1 ? 1.22 : 1}
                spaceBetween={variant === 1 ? 12 : 0}
                initialSlide={active}
                speed={reduced ? 0 : variant === 0 ? 520 : 400}
                onSwiper={(instance) => { swiper.current = instance; }}
                onSlideChange={(instance) => setActive(instance.activeIndex)}
                aria-label={tr('Swipe through photos', 'برای مرور تصاویر بکشید')}
              >
                {photos.map((photo, index) => (
                  <SwiperSlide key={photo.en} aria-hidden={index !== active && (variant !== 1 || index !== active + 1)}>
                    <img src={photo.image} alt={photo[language]} draggable="false" />
                  </SwiperSlide>
                ))}
              </Swiper>
              <button ref={expandButton} className="icon-button expand" type="button" aria-label={tr('Expand image', 'بزرگ‌نمایی تصویر')} onClick={() => setExpanded(true)}><Maximize2 /></button>
              {variant === 0 && <div className="overlay"><div ref={photoCaption}>{photos[active][language]}</div>{controls()}</div>}
            </div>
          </div>
          {variant !== 0 && (
            <div className="gallery-footer">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span className="photo-name" key={active} initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: reduced ? 0 : 0.2 }}>
                  {photos[active][language]}
                </motion.span>
              </AnimatePresence>
              {controls()}
            </div>
          )}
          {variant !== 2 && (
            <div className="progress" role="group" aria-label={tr('Jump to photo', 'رفتن به تصویر')}>
              {photos.map((photo, index) => <button type="button" key={photo.en} aria-label={photo[language]} aria-pressed={active === index} onClick={() => goTo(index)}><span /></button>)}
            </div>
          )}
          <span className="sr-only" aria-live="polite">{photos[active][language]}, {position}</span>
        </section>
        <div className="notes"><strong>{variantInfo.fit[dari ? 1 : 0]}</strong><p>{variantInfo.description[dari ? 1 : 0]}</p></div>
      </div>
      <dialog ref={dialog} aria-label={tr('Expanded photo', 'تصویر بزرگ‌شده')} onKeyDown={onArrows} onClose={() => { setExpanded(false); expandButton.current?.focus(); }}>
        {expanded && <div className="lightbox"><div className="lightbox-top"><span>{photos[active][language]}</span><button className="icon-button" type="button" autoFocus aria-label={tr('Close photo', 'بستن تصویر')} onClick={() => dialog.current.close()}><X /></button></div><img src={photos[active].image} alt={photos[active][language]} />{controls()}</div>}
      </dialog>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<Studio />);
