import React, { Suspense, lazy, useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  OFFICIAL_SOCIAL_LINKS,
  FacebookIcon,
  YoutubeIcon,
} from '../layout/Footer';
import { Button } from '../ui/Button';
import { ClickToCallButton } from '../ui/ClickToCallButton';
import { enqueueInquiry } from '../../lib/inquiryOutbox';
import { InquiryDeliveryStatus } from '../forms/InquiryDeliveryStatus';
import { MapSkeleton } from '../map/MapSkeleton';
import { getBranches, type Branch } from '../../lib/dbService';

const AttaieGoogleMap = lazy(() =>
  import('../map/AttaieGoogleMap').then((m) => ({ default: m.AttaieGoogleMap }))
);

const schema = z.object({
  name: z.string().min(2, 'contactSection.validation.name'),
  email: z.string().email('contactSection.validation.email'),
  phone: z.string().min(8, 'contactSection.validation.phone'),
  propertyName: z.string().optional(),
  message: z.string().min(10, 'contactSection.validation.message'),
});

type FormValues = z.infer<typeof schema>;

const INQUIRY_TOPICS = [
  'Buying a Property',
  'Renting / Leasing',
  'Off-Plan Signature Project',
  'List My Property',
  'Diaspora Advisory',
] as const;

const CONTACT_INFO = [
  {
    icon: Phone,
    label: 'Phone',
    value: '+93 782 222 279',
    href: 'tel:+93782222279',
  },
  {
    icon: MessageCircle,
    label: 'WhatsApp',
    value: '+93 782 222 279',
    href: 'https://wa.me/93782222279',
  },
  {
    icon: Mail,
    label: 'Email',
    value: 'info@attaieproperties.com',
    href: 'mailto:info@attaieproperties.com',
  },
  {
    icon: MapPin,
    label: 'Office',
    value: 'Street #13, Wazir Akbar Khan, Kabul, Afghanistan',
    href: undefined,
  },
  {
    icon: MapPin,
    label: 'Website',
    value: 'www.attaieproperties.com',
    href: 'https://www.attaieproperties.com',
  },
];

export const ContactSectionContent: React.FC = () => {
  const { t } = useTranslation();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [branchesError, setBranchesError] = useState(false);
  const [branchesRetry, setBranchesRetry] = useState(0);
  const branchMapItems = useMemo(() => branches.map(branch => ({ id: branch.id, title: branch.name, locationQuery: branch.address, href: '/contact' })), [branches]);
  useEffect(() => {
    let current = true;
    setBranchesLoading(true);
    setBranchesError(false);
    getBranches().then(records => {
      if (!Array.isArray(records) || !records.every(branch => branch && typeof branch.name === 'string' && typeof branch.address === 'string')) throw new Error('Invalid branch directory');
      if (current) setBranches(records);
    }).catch(() => { if (current) { setBranches([]); setBranchesError(true); } }).finally(() => { if (current) setBranchesLoading(false); });
    return () => { current = false; };
  }, [branchesRetry]);
  useEffect(() => {
    if (window.location.hash === '#inquiry-form') document.getElementById('inquiry-form')?.scrollIntoView();
  }, []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string>('Buying a Property');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, dirtyFields },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(schema), mode: 'onTouched' });

  const messageValue = watch('message') || '';

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await enqueueInquiry({
        name: data.name,
        email: data.email,
        phone: data.phone,
        message: `[${selectedTopic}] ${data.message}`,
        propertyName: data.propertyName || selectedTopic || 'General Inquiry',
      });
      reset();
    } catch (_err) {
      setSubmitError(t('inquiryDelivery.storageError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldClass = (hasError: boolean, isValidDirty?: boolean) =>
    `w-full px-4 py-3 rounded-xl border transition-colors duration-200 outline-none bg-white text-brand-navy placeholder:text-neutral-400 ${
      hasError
        ? 'border-red-400 focus:ring-2 focus:ring-red-400 focus:border-red-400'
        : isValidDirty
        ? 'border-status-available/60 focus:ring-2 focus:ring-brand-gold focus:border-brand-gold'
        : 'border-neutral-300 focus:ring-2 focus:ring-brand-gold focus:border-brand-gold'
    }`;

  return (
    <section className="section-padding" data-testid="about-contact-section">
      <div className="container-custom">
        <div className="flex flex-col lg:flex-row gap-12 max-w-5xl mx-auto">
          {/* Contact info sidebar */}
          <aside className="w-full lg:w-80 shrink-0">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <h2 className="text-xl font-bold text-brand-navy mb-6">{t('contactSection.detailsTitle')}</h2>
              <div className="space-y-5">
                {CONTACT_INFO.map(({ icon: Icon, label, value, href }) => (
                  <div key={label} className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-brand-gold/10 flex items-center justify-center shrink-0">
                      <Icon size={18} className="text-brand-gold" />
                    </div>
                    <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <p className="text-xs font-bold text-neutral-400 uppercase tracking-wide mb-0.5">
                        {t('contactSection.details.' + label)}
                      </p>
                      {href ? (
                        <a
                          href={href}
                          target={href.startsWith('http') ? '_blank' : undefined}
                          rel="noopener noreferrer"
                          className="text-brand-navy font-semibold hover:text-brand-gold transition-colors link-underline"
                        >
                          <bdi dir="ltr">{value}</bdi>
                        </a>
                      ) : (
                        <p className="text-brand-navy font-semibold">{t('footer.address')}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Official Facebook & YouTube Channels */}
              <div className="mt-8 p-5 rounded-2xl bg-white border border-brand-navy/10 shadow-brand-sm">
                <p className="text-brand-gold text-xs font-bold uppercase tracking-widest mb-3">
                  {t('contactSection.social')}
                </p>
                <div className="space-y-2.5">
                  {OFFICIAL_SOCIAL_LINKS.map((social) => {
                    const Icon = social.platform === 'facebook' ? FacebookIcon : YoutubeIcon;
                    return (
                      <a
                        key={social.url}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between gap-2.5 p-2 rounded-xl bg-brand-cream/70 hover:bg-brand-gold/10 border border-transparent hover:border-brand-gold/30 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-brand-gold/15 flex items-center justify-center shrink-0 text-brand-gold group-hover:bg-brand-gold group-hover:text-white transition-colors">
                            <Icon size={14} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider leading-none mb-0.5">
                              {social.label}
                            </p>
                            <p
                              className="text-xs font-semibold text-brand-navy group-hover:text-brand-gold transition-colors truncate"
                              dir="auto"
                            >
                              {social.name}
                            </p>
                          </div>
                        </div>
                        <ExternalLink
                          size={13}
                          className="text-neutral-400 group-hover:text-brand-gold shrink-0 transition-colors"
                        />
                      </a>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 p-5 rounded-2xl bg-brand-navy text-white">
                <p className="text-white text-xs font-bold uppercase tracking-widest mb-2">
                  {t('contactSection.hours')}
                </p>
                <p className="font-semibold">{t('contactSection.workdays')}</p>
                <p className="text-white/60 text-sm">{t('contactSection.worktime')}</p>
                <p className="font-semibold mt-3">{t('contactSection.friday')}</p>
                <p className="text-white/60 text-sm">{t('contactSection.closed')}</p>
              </div>

              <div className="mt-6">
                <p className="text-xs font-bold text-neutral-400 uppercase tracking-wide mb-3">
                  {t('contactSection.callback')}
                </p>
                <ClickToCallButton className="w-full justify-center" />
              </div>
            </motion.div>
          </aside>

          {/* Inquiry Form */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15 }}
            id="inquiry-form" tabIndex={-1} className="scroll-mt-28 min-w-0 flex-1 bg-white rounded-2xl border border-brand-navy/10 p-4 sm:p-8"
            style={{ boxShadow: 'var(--shadow-lg)' }}
          >
            <InquiryDeliveryStatus />
            <AnimatePresence mode="wait">
              <motion.form
                key="form"
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-xl font-bold text-brand-navy">{t('contactSection.formTitle')}</h3>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-gold">

                    <span>{t('contactSection.formContext')}</span>
                  </span>
                </div>

                <div>
                  <span className="block text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">
                    {t('contactSection.topic')}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {INQUIRY_TOPICS.map((topic, index) => {
                      const active = selectedTopic === topic;
                      return (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => {
                            setSelectedTopic(topic);
                            setValue('propertyName', topic);
                          }}
                          className={`relative max-w-full px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-normal ${
                            active
                              ? 'text-white'
                              : 'bg-brand-cream text-neutral-600 hover:text-brand-navy'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="contact-topic-pill"
                              className="absolute inset-0 bg-brand-navy rounded-xl"
                              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                            />
                          )}
                          <span className="relative z-10">{t('contactSection.topics.' + index)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-xs font-bold text-neutral-500 uppercase tracking-wide mb-1.5"
                    >
                      {t('contactSection.name')} <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="name" autoComplete="name"
                      {...register('name')}
                      placeholder={t('contactSection.namePlaceholder')}
                      className={fieldClass(!!errors.name, dirtyFields.name && !errors.name)}
                    />
                    <AnimatePresence>
                      {errors.name && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="flex items-center gap-1 text-red-500 text-xs mt-1.5 font-medium"
                        >
                          <AlertCircle size={12} aria-hidden="true" />
                          {t(errors.name.message || 'contactSection.validation.name')}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-xs font-bold text-neutral-500 uppercase tracking-wide mb-1.5"
                    >
                      {t('contactSection.phone')} <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="phone" dir="ltr" autoComplete="tel"
                      type="tel"
                      {...register('phone')}
                      placeholder="+93 70 123 4567"
                      className={fieldClass(
                        !!errors.phone,
                        dirtyFields.phone && !errors.phone
                      )}
                    />
                    <AnimatePresence>
                      {errors.phone && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="flex items-center gap-1 text-red-500 text-xs mt-1.5 font-medium"
                        >
                          <AlertCircle size={12} aria-hidden="true" />
                          {t(errors.phone.message || 'contactSection.validation.phone')}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-bold text-neutral-500 uppercase tracking-wide mb-1.5"
                  >
                    {t('contactSection.email')} <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="email" dir="ltr" autoComplete="email"
                    type="email"
                    {...register('email')}
                    placeholder="ahmad@example.com"
                    className={fieldClass(!!errors.email, dirtyFields.email && !errors.email)}
                  />
                  <AnimatePresence>
                    {errors.email && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="flex items-center gap-1 text-red-500 text-xs mt-1.5 font-medium"
                      >
                        <AlertCircle size={12} aria-hidden="true" />
                        {t(errors.email.message || 'contactSection.validation.email')}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <div>
                  <label
                    htmlFor="propertyName"
                    className="block text-xs font-bold text-neutral-500 uppercase tracking-wide mb-1.5"
                  >
                    {t('contactSection.property')}
                    <span className="text-neutral-400 font-normal ml-1">{t('contactSection.optional')}</span>
                  </label>
                  <input
                    id="propertyName"
                    {...register('propertyName')}
                    placeholder={t('contactSection.propertyPlaceholder')}
                    className={fieldClass(false)}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="message"
                      className="block text-xs font-bold text-neutral-500 uppercase tracking-wide"
                    >
                      {t('contactSection.message')} <span className="text-red-400">*</span>
                    </label>
                    <span className="text-[11px] text-neutral-400 tabular-nums">
                      {t('contactSection.characterCount', { count: messageValue.length })}
                    </span>
                  </div>
                  <textarea
                    id="message"
                    {...register('message')}
                    rows={5}
                    placeholder={t('contactSection.messagePlaceholder')}
                    className={`${fieldClass(
                      !!errors.message,
                      messageValue.length >= 10 && !errors.message
                    )} resize-none`}
                  />
                  <AnimatePresence>
                    {errors.message && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="flex items-center gap-1 text-red-500 text-xs mt-1.5 font-medium"
                      >
                        <AlertCircle size={12} aria-hidden="true" />
                        {t(errors.message.message || 'contactSection.validation.message')}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <AnimatePresence>
                  {submitError && (
                    <motion.p
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-1.5 text-red-500 text-sm font-medium p-3 bg-red-50 rounded-xl border border-red-200"
                    >
                      <AlertCircle size={16} aria-hidden="true" />
                      {submitError}
                    </motion.p>
                  )}
                </AnimatePresence>

                <Button type="submit" loading={isSubmitting} className="w-full">
                  {isSubmitting ? t('inquiryDelivery.saving') : t('inquiryForm.send')}
                </Button>

                <p className="text-xs text-neutral-400 text-center">
                  {t('contactSection.response')}
                </p>
              </motion.form>
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Interactive Kabul Offices & Directions Map */}
        <div className="max-w-5xl mx-auto mt-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-1 h-6 bg-brand-gold rounded-full" />
            <div>
              <h2 className="text-2xl font-display font-bold text-brand-navy">
                {t('contactSection.mapTitle')}
              </h2>
              <p className="text-sm text-neutral-500">
                {t('contactSection.mapBody')}
              </p>
            </div>
          </div>
          {branchesLoading ? <MapSkeleton heightClass="h-[520px]" label={t('contactSection.mapLoading')} /> : branchesError ? <div data-testid="branch-map-error" role="alert" className="rounded-xl border border-neutral-200 bg-brand-ivory p-6"><p>{t('mapUi.branchesError')}</p><button type="button" className="ap-ui-secondary mt-4" onClick={() => setBranchesRetry(value => value + 1)}>{t('mapUi.retry')}</button></div> : <Suspense fallback={<MapSkeleton heightClass="h-[520px]" label={t('contactSection.mapLoading')} />}>
            <AttaieGoogleMap
              mode="office"
              items={branchMapItems}
              heightClass="h-[520px]"
              showNeighborhoodTools={true}
              showDirections={true}
            />
          </Suspense>}
        </div>
      </div>
    </section>
  );
};
