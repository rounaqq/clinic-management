/**
 * Editable website content model for the CareNest CMS.
 *
 * This module is the single source of truth for the "content" half of the
 * published site (navigation, footer, page copy, SEO and image paths). The
 * doctor / service catalogue lives separately in the database. Everything here
 * is stored verbatim in the `website_content` row (`key = 'site_content'`) and
 * served to the public site through `/api/public/site`.
 *
 * The DEFAULT_* constants double as the initial CMS values, so the public site
 * and the admin editor always have a complete object even when an older
 * database row is missing the newer fields.
 */
import type { ClinicConfig, FAQItem } from '../types/clinic';

export interface SiteTestimonial {
  id: string;
  patientName: string;
  patientContext: string;
  department: string;
  doctorName: string;
  rating: number;
  quote: string;
}

export interface SectionVisibilityConfig {
  specialities: boolean;
  statsStrip: boolean;
  whyChooseUs: boolean;
  featuredDoctors: boolean;
  howItWorks: boolean;
  faqs: boolean;
  ctaBanner: boolean;
}

export interface SiteImagesContent {
  heroBackground: string;
  whyChoose3d: string;
  about3d: string;
  clinicInterior: string;
  navbarLogo: string;
  footerLogo: string;
}

export interface NavItem {
  label: string;
  to: string;
}

export interface SocialItem {
  label: string;
  url: string;
}

export interface NavigationContent {
  links: NavItem[];
  bookButtonLabel: string;
  staffLoginLabel: string;
  brandSubtitle: string;
}

export interface FooterContent {
  brandSubtitle: string;
  quickLinksHeading: string;
  quickLinks: NavItem[];
  hoursHeading: string;
  contactHeading: string;
  portalHeading: string;
  adminLabel: string;
  receptionLabel: string;
  emergencyNote: string;
  copyright: string;
  creditPrefix: string;
  creditName: string;
  creditUrl: string;
  creditLogo: string;
  socialLinks: SocialItem[];
}

export interface HomeCopy {
  doctorsHeading: string;
  doctorsDescription: string;
  doctorsCtaLabel: string;
  doctorsCardProfileLabel: string;
  doctorsCardBookLabel: string;
  servicesHeading: string;
  servicesDescription: string;
  servicesCtaLabel: string;
  bookingEyebrow: string;
  bookingHeading: string;
  bookingCtaLabel: string;
  faqEyebrow: string;
  faqHeading: string;
  faqDescription: string;
}

export interface AboutCopy {
  heading: string;
  storyHeading: string;
  visionEyebrow: string;
  visionCtaLabel: string;
  valuesEyebrow: string;
  valuesHeading: string;
}

export interface ServicesCopy {
  heading: string;
  description: string;
  searchPlaceholder: string;
  emptyHeading: string;
  emptyDescription: string;
  resetLabel: string;
  bookLabel: string;
}

export interface DoctorsCopy {
  heading: string;
  description: string;
  allLabel: string;
  searchPlaceholder: string;
  emptyHeading: string;
  emptyDescription: string;
  showAllLabel: string;
  profileLabel: string;
  bookLabel: string;
}

export interface DoctorProfileCopy {
  notFoundHeading: string;
  notFoundDescription: string;
  browseLabel: string;
  backLabel: string;
  availableBadge: string;
  experienceLabel: string;
  consultFeeHeading: string;
  bookLabel: string;
  aboutPrefix: string;
  educationHeading: string;
  certificationsHeading: string;
  availabilityHeading: string;
  availabilityHelper: string;
  schedulePrefix: string;
}

export interface ContactCopy {
  heading: string;
  description: string;
  detailsHeading: string;
  addressLabel: string;
  phoneLabel: string;
  emailLabel: string;
  hoursHeading: string;
  formHeading: string;
  formDisclaimer: string;
  successHeading: string;
  successNote: string;
  sendAnotherLabel: string;
  submitLabel: string;
}

export interface BookingCopy {
  badge: string;
  disclaimer: string;
  heading: string;
  description: string;
  stepLabels: string[];
}

export interface NotFoundCopy {
  badge: string;
  heading: string;
  description: string;
  backHomeLabel: string;
  bookLabel: string;
}

export interface CtaBannerCopy {
  title: string;
  description: string;
  primaryLabel: string;
  secondaryLabel: string;
}

export interface PagesContent {
  home: HomeCopy;
  about: AboutCopy;
  services: ServicesCopy;
  doctors: DoctorsCopy;
  doctorProfile: DoctorProfileCopy;
  contact: ContactCopy;
  booking: BookingCopy;
  notFound: NotFoundCopy;
  ctaBanner: CtaBannerCopy;
}

export interface SeoPageContent {
  title: string;
  description: string;
}

export interface SeoContent {
  titleSuffix: string;
  defaultDescription: string;
  shareImage: string;
  pages: Record<string, SeoPageContent>;
}

export interface PublishedSiteContent {
  config: ClinicConfig;
  faqs: FAQItem[];
  testimonials: SiteTestimonial[];
  images: SiteImagesContent;
  sectionVisibility?: SectionVisibilityConfig;
  footerNote: string;
  navigation: NavigationContent;
  footer: FooterContent;
  pages: PagesContent;
  seo: SeoContent;
}

export const DEFAULT_SECTION_VISIBILITY: SectionVisibilityConfig = {
  specialities: true,
  statsStrip: true,
  whyChooseUs: true,
  featuredDoctors: true,
  howItWorks: true,
  faqs: true,
  ctaBanner: true,
};

export const DEFAULT_SITE_IMAGES: SiteImagesContent = {
  heroBackground: '/images/hero-carenest-bg.jpg',
  whyChoose3d: '/images/why-choose-dark-3d.jpg',
  about3d: '/images/hero-clinic-suite.jpg',
  clinicInterior: '/images/contact-clinic-navy.jpg',
  navbarLogo: '',
  footerLogo: '',
};

export const DEFAULT_NAVIGATION: NavigationContent = {
  links: [
    { label: 'Home', to: '/' },
    { label: 'About Us', to: '/about' },
    { label: 'Services & Specialities', to: '/services' },
    { label: 'Our Doctors', to: '/doctors' },
    { label: 'Contact Us', to: '/contact' },
  ],
  bookButtonLabel: 'Book Appointment',
  staffLoginLabel: 'Staff Login',
  brandSubtitle: 'Medical Clinic',
};

export const DEFAULT_FOOTER: FooterContent = {
  brandSubtitle: 'Medical Clinic',
  quickLinksHeading: 'Quick Links',
  quickLinks: [
    { label: 'Home', to: '/' },
    { label: 'About Us', to: '/about' },
    { label: 'Services & Specialities', to: '/services' },
    { label: 'Our Doctors', to: '/doctors' },
    { label: 'Book Appointment', to: '/book' },
    { label: 'Contact Us', to: '/contact' },
  ],
  hoursHeading: 'Clinic Hours',
  contactHeading: 'Contact & Location',
  portalHeading: 'Staff Portals',
  adminLabel: 'Admin Login',
  receptionLabel: 'Receptionist Login',
  emergencyNote:
    'For medical emergencies, call {phone} (India emergency helpline) or reach your nearest hospital.',
  copyright: '\u00a9 {year} {name}. All rights reserved.',
  creditPrefix: 'Designed and engineered by',
  creditName: 'BluMargins Technologies',
  creditUrl: 'https://www.blumargins.com/',
  creditLogo: '/images/blumargins-logo.png',
  socialLinks: [],
};

export const DEFAULT_PAGES: PagesContent = {
  home: {
    doctorsHeading: 'Meet our board-certified specialists',
    doctorsDescription:
      'Experienced doctors across six specialities. View full profiles or book an available slot.',
    doctorsCtaLabel: 'View All Doctors',
    doctorsCardProfileLabel: 'Profile',
    doctorsCardBookLabel: 'Book Visit',
    servicesHeading: 'Six core outpatient departments under one roof',
    servicesDescription:
      'Every department offers transparent consultation fees, unhurried visits, and direct online scheduling.',
    servicesCtaLabel: 'Explore All Services',
    bookingEyebrow: 'How It Works',
    bookingHeading: 'Book your clinic visit in four simple steps',
    bookingCtaLabel: 'Start Booking Flow',
    faqEyebrow: 'Frequently Asked Questions',
    faqHeading: 'Answers to common questions',
    faqDescription: 'Everything you need to know about CareNest appointments and scheduling.',
  },
  about: {
    heading: 'Thoughtful, connected healthcare built around patients.',
    storyHeading: 'Why we built CareNest Medical Clinic',
    visionEyebrow: 'Our Vision',
    visionCtaLabel: 'Meet Our Physicians',
    valuesEyebrow: 'Clinical Standards',
    valuesHeading: 'Four principles that guide every visit',
  },
  services: {
    heading: 'Six outpatient specialities with transparent fees',
    description:
      'Explore our six medical departments. Select any speciality to book directly with a CareNest specialist.',
    searchPlaceholder: 'Search specialities...',
    emptyHeading: 'No matching specialities found',
    emptyDescription: 'Try clearing your search or selecting another department.',
    resetLabel: 'Reset Filters',
    bookLabel: 'Book This Speciality',
  },
  doctors: {
    heading: 'Meet our six CareNest specialists',
    description:
      'Browse fictional demo profiles across General Medicine, Dermatology, Cardiology, Orthopaedics, Physiotherapy, and Dentistry.',
    allLabel: 'All Specialities',
    searchPlaceholder: 'Search doctor or speciality...',
    emptyHeading: 'No physicians found',
    emptyDescription: 'Try resetting your speciality filter or search term.',
    showAllLabel: 'Show All Physicians',
    profileLabel: 'Full Profile',
    bookLabel: 'Book',
  },
  doctorProfile: {
    notFoundHeading: 'Doctor profile not found',
    notFoundDescription:
      'The physician profile you are looking for does not exist or may have been moved.',
    browseLabel: 'Browse All Doctors',
    backLabel: 'Back to Our Doctors',
    availableBadge: 'Demo Profile',
    experienceLabel: 'years experience',
    consultFeeHeading: 'Consultation Fee',
    bookLabel: 'Book Appointment',
    aboutPrefix: 'About',
    educationHeading: 'Education & Training (Demo)',
    certificationsHeading: 'Certifications & Memberships',
    availabilityHeading: 'Weekly Appointment Slots (Demo)',
    availabilityHelper: 'Grayed-out times represent already-booked slots.',
    schedulePrefix: 'Schedule with',
  },
  contact: {
    heading: 'Get in touch with CareNest',
    description:
      'Have a question about our six specialities, clinic hours, or appointment scheduling? Send our clinic desk a message below.',
    detailsHeading: 'Clinic Details',
    addressLabel: 'Address',
    phoneLabel: 'Phone',
    emailLabel: 'Email',
    hoursHeading: 'Opening Hours',
    formHeading: 'Send a Message',
    formDisclaimer: 'Demo contact desk — please do not submit sensitive personal health information.',
    successHeading: 'Message Received',
    successNote: 'Thank you for testing the CareNest contact form.',
    sendAnotherLabel: 'Send Another Message',
    submitLabel: 'Send Message',
  },
  booking: {
    badge: 'Online Appointment Booking (Demo Data)',
    disclaimer: 'Demo Prototype — Do not enter real patient health data',
    heading: 'Book an Appointment',
    description:
      'Complete the steps below to select your specialist, pick an open slot, and confirm your appointment in the CareNest system.',
    stepLabels: [
      'Speciality & Doctor',
      'Date',
      'Time Slot',
      'Patient Details',
      'Review',
      'Confirmation',
    ],
  },
  notFound: {
    badge: '404',
    heading: 'Page not found',
    description:
      'The page you requested does not exist on CareNest. Return home or book an appointment.',
    backHomeLabel: 'Back Home',
    bookLabel: 'Book Appointment',
  },
  ctaBanner: {
    title: 'Ready to schedule your visit?',
    description:
      'Choose your preferred physician, pick an open time slot, and receive instant confirmation—with zero phone hold times.',
    primaryLabel: 'Book Appointment',
    secondaryLabel: 'Contact Clinic',
  },
};

export const DEFAULT_SEO: SeoContent = {
  titleSuffix: 'CareNest — Modern Multi-Speciality Clinic',
  defaultDescription:
    'A modern multi-speciality outpatient clinic bringing together six core medical departments, transparent consultation fees, and seamless online scheduling.',
  shareImage: '/images/hero-carenest-bg.jpg',
  pages: {
    '/': { title: 'Home', description: 'Book an appointment with a CareNest specialist online.' },
    '/about': {
      title: 'About Us',
      description: 'Learn about the CareNest Medical Clinic mission, vision and clinical standards.',
    },
    '/services': {
      title: 'Services & Specialities',
      description: 'Explore our six outpatient specialities with transparent consultation fees.',
    },
    '/doctors': {
      title: 'Our Doctors',
      description: 'Meet the CareNest specialists across our six medical departments.',
    },
    '/book': {
      title: 'Book an Appointment',
      description: 'Book your CareNest consultation online in a few simple steps.',
    },
    '/contact': {
      title: 'Contact Us',
      description: 'Contact the CareNest clinic desk, view opening hours and location details.',
    },
  },
};

const FALLBACK_PAGE_SEO: SeoPageContent = {
  title: DEFAULT_SEO.titleSuffix,
  description: DEFAULT_SEO.defaultDescription,
};

/**
 * Fills any missing CMS fields from the DEFAULT_* constants. Safe to call with a
 * partial object (e.g. an older database row) — used by both the public site
 * provider and the admin editor so new fields are always present.
 */
export function mergeSiteContent(
  partial: Partial<PublishedSiteContent> | null | undefined,
): PublishedSiteContent {
  const p = (partial ?? {}) as Partial<PublishedSiteContent>;
  return {
    ...(p as PublishedSiteContent),
    images: { ...DEFAULT_SITE_IMAGES, ...(p.images ?? {}) },
    sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY, ...(p.sectionVisibility ?? {}) },
    navigation: { ...DEFAULT_NAVIGATION, ...(p.navigation ?? {}) },
    footer: { ...DEFAULT_FOOTER, ...(p.footer ?? {}) },
    pages: {
      home: { ...DEFAULT_PAGES.home, ...(p.pages?.home ?? {}) },
      about: { ...DEFAULT_PAGES.about, ...(p.pages?.about ?? {}) },
      services: { ...DEFAULT_PAGES.services, ...(p.pages?.services ?? {}) },
      doctors: { ...DEFAULT_PAGES.doctors, ...(p.pages?.doctors ?? {}) },
      doctorProfile: { ...DEFAULT_PAGES.doctorProfile, ...(p.pages?.doctorProfile ?? {}) },
      contact: { ...DEFAULT_PAGES.contact, ...(p.pages?.contact ?? {}) },
      booking: { ...DEFAULT_PAGES.booking, ...(p.pages?.booking ?? {}) },
      notFound: { ...DEFAULT_PAGES.notFound, ...(p.pages?.notFound ?? {}) },
      ctaBanner: { ...DEFAULT_PAGES.ctaBanner, ...(p.pages?.ctaBanner ?? {}) },
    },
    seo: {
      ...DEFAULT_SEO,
      ...(p.seo ?? {}),
      pages: { ...DEFAULT_SEO.pages, ...(p.seo?.pages ?? {}) },
    },
  };
}

/** Resolves the SEO entry for a given route path, with sensible fallbacks. */
export function seoForPath(seo: SeoContent | undefined, pathname: string): SeoPageContent {
  const resolved = seo ?? DEFAULT_SEO;
  const exact = resolved.pages?.[pathname];
  if (exact) return exact;
  if (pathname.startsWith('/doctors/')) {
    return resolved.pages?.['/doctors'] ?? FALLBACK_PAGE_SEO;
  }
  return { title: resolved.titleSuffix, description: resolved.defaultDescription };
}
