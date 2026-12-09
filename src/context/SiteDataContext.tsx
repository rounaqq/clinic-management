import { useEffect, useState, type ReactNode } from 'react';
import { clinicConfig as fallbackConfig } from '../data/clinicConfig';
import { doctorsData as fallbackDoctors } from '../data/doctors';
import { faqsData as fallbackFaqs } from '../data/faqs';
import { servicesData as fallbackServices } from '../data/services';
import {
  DEFAULT_FOOTER,
  DEFAULT_NAVIGATION,
  DEFAULT_PAGES,
  DEFAULT_SEO,
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_SITE_IMAGES,
  mergeSiteContent,
  type FooterContent,
  type NavigationContent,
  type PagesContent,
  type SeoContent,
  type SiteImagesContent,
  type SiteTestimonial,
} from '../data/siteContent';
import type { PublishedSiteContent } from '../services/adminApi';
import type { ClinicConfig, Doctor, FAQItem, Service } from '../types/clinic';
import { SiteDataContext } from './useSiteData';

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ClinicConfig>(fallbackConfig);
  const [faqs, setFaqs] = useState<FAQItem[]>(fallbackFaqs);
  const [testimonials, setTestimonials] = useState<SiteTestimonial[]>([]);
  const [images, setImages] = useState<SiteImagesContent>(DEFAULT_SITE_IMAGES);
  const [sectionVisibility, setSectionVisibility] = useState(DEFAULT_SECTION_VISIBILITY);
  const [footerNote, setFooterNote] = useState(
    'Phase 2 Integrated Clinic Website & Management Portal (Demo Data).',
  );
  const [navigation, setNavigation] = useState<NavigationContent>(DEFAULT_NAVIGATION);
  const [footer, setFooter] = useState<FooterContent>(DEFAULT_FOOTER);
  const [pages, setPages] = useState<PagesContent>(DEFAULT_PAGES);
  const [seo, setSeo] = useState<SeoContent>(DEFAULT_SEO);
  const [doctors, setDoctors] = useState<Doctor[]>(fallbackDoctors);
  const [services, setServices] = useState<Service[]>(fallbackServices);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/public/site')
      .then(async (res) => {
        if (!res.ok) throw new Error(`API unavailable (${res.status})`);
        return res.json() as Promise<{
          content: PublishedSiteContent | null;
          doctors: Doctor[];
          services: Service[];
        }>;
      })
      .then((data) => {
        if (!active) return;
        // Merge with defaults so an older database row still exposes every
        // editable field (navigation, footer, page copy, SEO) on the public site.
        const content = mergeSiteContent(data.content);
        setConfig(content.config);
        setFaqs(content.faqs);
        setTestimonials(content.testimonials ?? []);
        setImages(content.images);
        setSectionVisibility(content.sectionVisibility ?? DEFAULT_SECTION_VISIBILITY);
        setFooterNote(content.footerNote);
        setNavigation(content.navigation);
        setFooter(content.footer);
        setPages(content.pages);
        setSeo(content.seo);
        if (Array.isArray(data.doctors)) setDoctors(data.doctors);
        if (Array.isArray(data.services)) setServices(data.services);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to reach clinic server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <SiteDataContext.Provider
      value={{
        config,
        faqs,
        testimonials,
        images,
        sectionVisibility,
        footerNote,
        navigation,
        footer,
        pages,
        seo,
        doctors,
        services,
        loading,
        error,
        refresh: () => setReloadKey((k) => k + 1),
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}
