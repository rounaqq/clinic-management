import { createContext, useContext } from 'react';
import { clinicConfig as fallbackConfig } from '../data/clinicConfig';
import { doctorsData as fallbackDoctors } from '../data/doctors';
import { faqsData as fallbackFaqs } from '../data/faqs';
import { servicesData as fallbackServices } from '../data/services';
import type { PublishedSiteContent, SectionVisibilityConfig } from '../services/adminApi';
import type { ClinicConfig, Doctor, FAQItem, Service } from '../types/clinic';

export interface SiteDataContextValue {
  config: ClinicConfig;
  faqs: FAQItem[];
  images: PublishedSiteContent['images'];
  sectionVisibility: SectionVisibilityConfig;
  footerNote: string;
  doctors: Doctor[];
  services: Service[];
  loading: boolean;
  error: string;
  refresh: () => void;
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

export const DEFAULT_IMAGES: PublishedSiteContent['images'] = {
  heroBackground: '/images/hero-carenest-bg.jpg',
  whyChoose3d: '/images/why-choose-dark-3d.jpg',
  about3d: '/images/hero-clinic-suite.jpg',
  clinicInterior: '/images/contact-clinic-navy.jpg',
};

export const SiteDataContext = createContext<SiteDataContextValue>({
  config: fallbackConfig,
  faqs: fallbackFaqs,
  images: DEFAULT_IMAGES,
  sectionVisibility: DEFAULT_SECTION_VISIBILITY,
  footerNote: 'Phase 2 Integrated Clinic Website & Management Portal (Demo Data).',
  doctors: fallbackDoctors,
  services: fallbackServices,
  loading: false,
  error: '',
  refresh: () => {},
});

export function useSiteData() {
  return useContext(SiteDataContext);
}

