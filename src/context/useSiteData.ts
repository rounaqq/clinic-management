import { createContext, useContext } from 'react';
import { clinicConfig as fallbackConfig } from '../data/clinicConfig';
import { doctorsData as fallbackDoctors } from '../data/doctors';
import { faqsData as fallbackFaqs } from '../data/faqs';
import { servicesData as fallbackServices } from '../data/services';
import {
  DEFAULT_FOOTER,
  DEFAULT_NAVIGATION,
  DEFAULT_PAGES,
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_SEO,
  DEFAULT_SITE_IMAGES,
  type FooterContent,
  type NavigationContent,
  type PagesContent,
  type SeoContent,
  type SiteImagesContent,
  type SiteTestimonial,
  type SectionVisibilityConfig,
} from '../data/siteContent';
import type { ClinicConfig, Doctor, FAQItem, Service } from '../types/clinic';

export interface SiteDataContextValue {
  config: ClinicConfig;
  faqs: FAQItem[];
  testimonials: SiteTestimonial[];
  images: SiteImagesContent;
  sectionVisibility: SectionVisibilityConfig;
  footerNote: string;
  navigation: NavigationContent;
  footer: FooterContent;
  pages: PagesContent;
  seo: SeoContent;
  doctors: Doctor[];
  services: Service[];
  loading: boolean;
  error: string;
  refresh: () => void;
}

export { DEFAULT_SECTION_VISIBILITY, DEFAULT_SITE_IMAGES as DEFAULT_IMAGES };

export const SiteDataContext = createContext<SiteDataContextValue>({
  config: fallbackConfig,
  faqs: fallbackFaqs,
  testimonials: [],
  images: DEFAULT_SITE_IMAGES,
  sectionVisibility: DEFAULT_SECTION_VISIBILITY,
  footerNote: 'Phase 2 Integrated Clinic Website & Management Portal (Demo Data).',
  navigation: DEFAULT_NAVIGATION,
  footer: DEFAULT_FOOTER,
  pages: DEFAULT_PAGES,
  seo: DEFAULT_SEO,
  doctors: fallbackDoctors,
  services: fallbackServices,
  loading: false,
  error: '',
  refresh: () => {},
});

export function useSiteData() {
  return useContext(SiteDataContext);
}
