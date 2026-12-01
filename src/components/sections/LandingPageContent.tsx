import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  motion,
  AnimatePresence,
} from 'motion/react';
import {
  MapPin,
  Building2,
  Bed,
  CircleDollarSign,
  Search,
  ShieldCheck,
  Users,
  ArrowRight,
  ChevronDown,
  MessageCircle,
  Phone,
  RotateCcw,
} from 'lucide-react';
import { PromoBanner } from './PromoBanner';
import { PopularLocationsSection } from './PopularLocationsSection';
import { ServicesSection } from './ServicesSection';
import { HotDealsSection } from './HotDealsSection';
import { PropertyCard } from '../ui/PropertyCard';
import { MotionCarousel } from '../ui/MotionCarousel';
import { PropertyCardSkeleton } from '../ui/PropertyCardSkeleton';
import { SectionHeader } from '../ui/SectionHeader';
import { ClickToCallButton } from '../ui/ClickToCallButton';
import { ExpandingCards } from '../ui/expanding-cards';
import { mapProjectsToExpandingCards } from '../ui/demo';
import { getProperties, getProjects, type Property, type Project } from '../../lib/dbService';
import { LandingHeroBackground } from './LandingHeroBackground';
import { setupArchitecturalMotion } from '../../../packages/customer-design-system/interactions.mjs';

const WHATSAPP_NUMBER = '93782222279';

const FEATURED_PROPERTIES_LIMIT = 6;
const FEATURED_PROJECTS_LIMIT = 8;

function toPropertyCardProps(p: Property) {
  return {
    id: String(p.id),
    serialNumber: p.serial_number,
    title: p.title,
    price: p.price,
    location: p.location,
    beds: p.beds ?? undefined,
    baths: p.baths ?? undefined,
    area: p.area ?? undefined,
    floor: p.floor ?? undefined,
    status: p.status,
    type: p.type,
    listingType: p.listing_type,
    image: p.image_url,
    galleryImages: p.gallery_images,
  };
}

type FilterTab = 'All' | 'For Sale' | 'For Rent' | 'Commercial';
const FILTER_TABS: Array<{ id: FilterTab; labelKey: string }> = [
  { id: 'All', labelKey: 'landing.filterAll' },
  { id: 'For Sale', labelKey: 'landing.filterForSale' },
  { id: 'For Rent', labelKey: 'landing.filterForRent' },
  { id: 'Commercial', labelKey: 'landing.filterCommercial' },
];

interface HeroSelectOption {
  label: string;
  value: string;
}

function HeroSelect({
  id,
  label,
  value,
  options,
  onChange,
  icon: Icon,
}: {
  id: string;
  label: string;
  value: string;
  options: HeroSelectOption[];
  onChange: (value: string) => void;
  icon: typeof MapPin;
}) {
  return (
    <div className="site-search-field">
      <label htmlFor={id}><Icon size={15} aria-hidden="true" />{label}</label>
      <div className="site-search-select">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <ChevronDown size={15} aria-hidden="true" />
      </div>
    </div>
  );
}

export const LandingPageContent = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => setupArchitecturalMotion(heroRef.current), []);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const [properties, setProperties] = useState<Property[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const [featuredError, setFeaturedError] = useState(false);
  const [featuredRetry, setFeaturedRetry] = useState(0);

  const kabulLocations: HeroSelectOption[] = [
    { label: t('landing.allKabul'), value: '' },
    { label: t('locations.wakName'), value: 'Wazir Akbar Khan' },
    { label: t('locations.snName'), value: 'Shahr-e-Naw' },
    { label: t('locations.sherpur'), value: 'Sherpur' },
    { label: t('locations.karteParwan'), value: 'Karte Parwan' },
    { label: t('locations.karteChar'), value: 'Karte Char' },
    { label: t('locations.karteSe'), value: 'Karte Se' },
    { label: t('locations.kololaPushta'), value: 'Kolola Pushta' },
    { label: t('locations.darulaman'), value: 'Darulaman' },
    { label: t('locations.microrayan'), value: 'Microrayan' },
    { label: t('locations.taimaniName'), value: 'Taimani' },
  ];

  const propertyTypeOptions: HeroSelectOption[] = [
    { label: t('landing.allTypes'), value: '' },
    { label: t('propertyTypes.Apartment'), value: 'Apartment' },
    { label: t('propertyTypes.House'), value: 'House' },
    { label: t('propertyTypes.Villa'), value: 'Villa' },
    { label: t('propertyTypes.Commercial'), value: 'Commercial' },
    { label: t('propertyTypes.Land'), value: 'Land' },
  ];

  const bedroomOptions: HeroSelectOption[] = [
    { label: t('landing.any'), value: '' },
    { label: t('landing.oneBed'), value: '1' },
    { label: t('landing.bedsExact', { count: 2 }), value: '2' },
    { label: t('landing.bedsExact', { count: 3 }), value: '3' },
    { label: t('landing.bedsExact', { count: 4 }), value: '4' },
    { label: t('landing.bedsPlus', { count: 5 }), value: '5+' },
  ];

  const budgetOptions: HeroSelectOption[] = [
    { label: t('landing.anyBudget'), value: '' },
    { label: t('landing.budgetUnder75k'), value: '75000' },
    { label: t('landing.budgetUpTo125k'), value: '125000' },
    { label: t('landing.budgetUpTo200k'), value: '200000' },
    { label: t('landing.budgetUpTo350k'), value: '350000' },
    { label: t('landing.budgetUpTo500k'), value: '500000' },
    { label: t('landing.budgetUpTo1m'), value: '1000000' },
  ];

  // Hero Search Bar state
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedBeds, setSelectedBeds] = useState('');
  const [selectedBudget, setSelectedBudget] = useState('');

  const activeSearchCriteriaCount = [
    selectedLocation,
    selectedType,
    selectedBeds,
    selectedBudget,
  ].filter(Boolean).length;

  useEffect(() => {
    let active = true;
    setLoadingFeatured(true);
    setFeaturedError(false);
    getProperties()
      .then((items) => {
        if (!Array.isArray(items)) throw new Error('Invalid property response');
        if (active) setProperties(items.slice(0, FEATURED_PROPERTIES_LIMIT));
      })
      .catch(() => { if (active) setFeaturedError(true); })
      .finally(() => { if (active) setLoadingFeatured(false); });
    return () => { active = false; };
  }, [featuredRetry]);

  useEffect(() => {
    let active = true;
    getProjects()
      .then((items) => { if (active && Array.isArray(items)) setProjects(items.slice(0, FEATURED_PROJECTS_LIMIT)); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedLocation) params.set('search', selectedLocation);
    if (selectedType) params.set('type', selectedType);
    if (selectedType === 'Commercial') params.set('purpose', 'commercial');
    if (selectedBeds) params.set('beds', selectedBeds);
    if (selectedBudget) params.set('maxPrice', selectedBudget);
    const qs = params.toString();
    navigate(qs ? `/properties?${qs}` : '/properties');
  };

  const featuredProperties = properties.map(toPropertyCardProps);
  const expandingProjectItems = React.useMemo(
    () => mapProjectsToExpandingCards(projects),
    [projects]
  );

  const filteredProperties = featuredProperties.filter((p) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'For Sale') return p.listingType === 'sale';
    if (activeFilter === 'For Rent') return p.listingType === 'rent';
    if (activeFilter === 'Commercial') return p.type === 'Commercial';
    return true;
  });

  return (
    <>
      <section ref={heroRef} className="site-hero" aria-labelledby="site-hero-title">
        <div className="container-custom">
          <div className="site-hero-grid">
            <div className="site-hero-copy" data-ap-motion>
              <p className="site-hero-location">
                <MapPin size={16} aria-hidden="true" />{t('landing.heroLocation')}
              </p>
              <h1 id="site-hero-title">{t('landing.heroTitle')}</h1>
              <p className="site-hero-summary">{t('landing.heroSubtitle')}</p>
              <div className="site-hero-actions">
                <Link to="/properties" className="ap-ui-primary">
                  {t('landing.exploreProperties')}
                  <ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" />
                </Link>
                <Link to="/projects" className="site-text-action">{t('landing.viewSignatureProjects')}</Link>
              </div>
            </div>
            <LandingHeroBackground />
          </div>

          <form className="site-search ap-ui-panel" onSubmit={handleHeroSearch} aria-label={t('landing.searchButton')} data-ap-motion>
            <HeroSelect id="hero-location" label={t('landing.searchLocationLabel')} value={selectedLocation} options={kabulLocations} onChange={setSelectedLocation} icon={MapPin} />
            <HeroSelect id="hero-type" label={t('landing.searchTypeLabel')} value={selectedType} options={propertyTypeOptions} onChange={setSelectedType} icon={Building2} />
            <HeroSelect id="hero-beds" label={t('landing.searchBedsLabel')} value={selectedBeds} options={bedroomOptions} onChange={setSelectedBeds} icon={Bed} />
            <HeroSelect id="hero-budget" label={t('landing.searchBudgetLabel')} value={selectedBudget} options={budgetOptions} onChange={setSelectedBudget} icon={CircleDollarSign} />
            <button type="submit" className="ap-ui-primary">
              <Search size={18} aria-hidden="true" />{t('landing.searchButton')}
            </button>
          </form>

          <AnimatePresence>
            {activeSearchCriteriaCount > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="site-search-feedback"
              >
                <p role="status">
                  <strong>{t('landing.activeFilter')}</strong>{' '}
                  {[
                    kabulLocations.find(({ value }) => value === selectedLocation)?.label,
                    propertyTypeOptions.find(({ value }) => value === selectedType)?.label,
                    selectedBeds && bedroomOptions.find(({ value }) => value === selectedBeds)?.label,
                    selectedBudget && budgetOptions.find(({ value }) => value === selectedBudget)?.label,
                  ].filter(Boolean).join(' · ')}
                </p>
                <button
                  type="button"
                  className="site-text-action"
                  onClick={() => {
                    setSelectedLocation('');
                    setSelectedType('');
                    setSelectedBeds('');
                    setSelectedBudget('');
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" />{t('landing.reset')}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <ul className="site-hero-pillars">
            <li><ShieldCheck size={19} aria-hidden="true" />{t('landing.pillar1')}</li>
            <li><Building2 size={19} aria-hidden="true" />{t('landing.pillar2')}</li>
            <li><Users size={19} aria-hidden="true" />{t('landing.pillar3')}</li>
          </ul>
        </div>
      </section>

      {/* ── 2. SIGNATURE PROJECTS EXPANDING CARDS SECTION ── */}
      <section
        className="py-12 md:py-16 bg-brand-cream"
        data-testid="signature-projects-expanding-section"
      >
        <div className="container-custom">
          <SectionHeader
            eyebrow={t('landing.projectsEyebrow')}
            title={t('landing.projectsTitle')}
            subtitle={t('landing.projectsSubtitle')}
            cta={{ label: t('landing.viewAllProjects'), href: '/projects' }}
          />
          {expandingProjectItems.length > 0 ? (
            <ExpandingCards items={expandingProjectItems} defaultActiveIndex={0} />
          ) : (
            <div className="rounded-2xl border border-neutral-200 bg-white p-12 text-center">
              <Building2 size={32} className="mx-auto text-brand-gold/60 mb-3" />
              <p className="text-brand-navy font-semibold text-base mb-1">
                {t('landing.projectsEmptyTitle')}
              </p>
              <p className="text-neutral-500 text-sm">
                {t('landing.projectsEmptySubtitle')}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ── 3. LATEST PROPERTIES SECTION ─────────────────────────────────── */}
      <section className="py-12 md:py-16 bg-brand-cream">
        <div className="container-custom">
          {/* Header Row matching Stitch design */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <h2 className="text-2xl md:text-3xl font-display font-bold text-brand-navy">
              {t('landing.latestPropertiesTitle')}
            </h2>
            <Link
              to="/properties"
              className="inline-flex items-center gap-2 text-sm font-bold text-brand-gold hover:text-brand-gold-dark transition-colors group"
            >
              <span>{t('landing.viewAllProperties')}</span>
              <ArrowRight
                size={17}
                strokeWidth={2.4}
                className="group-hover:translate-x-1 transition-transform rtl:rotate-180"
              />
            </Link>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-2 flex-wrap">
              {FILTER_TABS.map((tab) => {
                const isActive = tab.id === activeFilter;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`relative px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'site-selected'
                        : 'bg-white text-neutral-600 border border-brand-navy/10 hover:border-brand-gold hover:text-brand-navy'
                    }`}
                  >
                    {t(tab.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Featured Listings: Default Swiper Carousel */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFilter}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {loadingFeatured && filteredProperties.length === 0 ? (
                <div
                  role="status"
                  aria-busy="true"
                  aria-label={t('landing.loadingProperties')}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12"
                >
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <PropertyCardSkeleton key={idx} />
                  ))}
                </div>
              ) : featuredError ? (
                <div className="ap-ui-panel p-6" role="alert">
                  <p>{t('inventoryState.loadError')}</p>
                  <button type="button" className="site-text-action mt-1 text-sm" onClick={() => setFeaturedRetry((attempt) => attempt + 1)}>
                    {t('inventoryState.retry')}
                  </button>
                </div>
              ) : filteredProperties.length > 0 ? (
                <MotionCarousel
                  gap={24}
                  slidesPerView={{ base: 1, sm: 2, lg: 3 }}
                  autoplayDelay={5500}
                  showNavigation
                  showPagination
                  className="pb-12"
                >
                  {filteredProperties.map((prop) => (
                    <div key={prop.id} className="h-auto">
                      <PropertyCard {...prop} />
                    </div>
                  ))}
                </MotionCarousel>
              ) : (
                <div className="rounded-2xl border border-neutral-200 bg-white p-12 text-center">
                  <Building2 size={32} className="mx-auto text-brand-gold/60 mb-3" />
                  <p className="text-brand-navy font-semibold text-base mb-1">
                    {properties.length === 0
                      ? t('landing.propertiesEmptyTitle')
                      : t('landing.noMatchingFilter')}
                  </p>
                  {properties.length === 0 && (
                    <p className="text-neutral-500 text-sm">
                      {t('landing.propertiesEmptySubtitle')}
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <PromoBanner
        eyebrow={t('landing.promoEyebrow')}
        title={t('landing.promoTitle')}
        description={t('landing.promoDesc')}
        bullets={[
          t('landing.promoBullet1'),
          t('landing.promoBullet2'),
          t('landing.promoBullet3'),
          t('landing.promoBullet4'),
        ]}
        ctaLabel={t('landing.promoCta')}
        ctaHref="/contact"
        imageSide="left"
        projectCovers={projects
          .filter((p) => Boolean(p.image_url))
          .map((p) => ({
            imageUrl: p.image_url as string,
            projectName: p.name,
            projectLocation: p.location,
          }))}
      />

      <PopularLocationsSection />

      <ServicesSection />

      <HotDealsSection />

      <section className="site-section-heading border-t border-neutral-200 py-16 md:py-20">
        <div className="container-custom grid items-center gap-7 md:grid-cols-2">
          <div>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-brand-navy leading-tight">
              {t('landing.ctaTitleBefore')} {t('landing.ctaTitleHighlight')} {t('landing.ctaTitleAfter')}
            </h2>
            <p className="mt-3 max-w-xl text-neutral-600 leading-relaxed">{t('landing.ctaSubtitle')}</p>
          </div>
          <div className="flex flex-wrap justify-start md:justify-end items-center gap-3">
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="ap-ui-secondary inline-flex items-center justify-center gap-2 text-sm font-semibold hover:bg-brand-cream">
              <MessageCircle size={18} aria-hidden="true" /> {t('landing.whatsappUs')}
            </a>
            <a href="tel:+93782222279" aria-label={`${t('landing.callDirect')}: +93 782 222 279`} className="ap-ui-secondary inline-flex items-center justify-center gap-2 text-sm font-semibold hover:bg-brand-cream">
              <Phone size={17} aria-hidden="true" /> <span dir="ltr">+93 782 222 279</span>
            </a>
            <ClickToCallButton />
          </div>
        </div>
      </section>
    </>
  );
};
