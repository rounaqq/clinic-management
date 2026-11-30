import { useEffect, useState, type ReactNode } from 'react';
import { clinicConfig as fallbackConfig } from '../data/clinicConfig';
import { doctorsData as fallbackDoctors } from '../data/doctors';
import { faqsData as fallbackFaqs } from '../data/faqs';
import { servicesData as fallbackServices } from '../data/services';
import type { PublishedSiteContent } from '../services/adminApi';
import type { ClinicConfig, Doctor, FAQItem, Service } from '../types/clinic';
import { DEFAULT_IMAGES, DEFAULT_SECTION_VISIBILITY, SiteDataContext } from './useSiteData';

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ClinicConfig>(fallbackConfig);
  const [faqs, setFaqs] = useState<FAQItem[]>(fallbackFaqs);
  const [images, setImages] = useState<PublishedSiteContent['images']>(DEFAULT_IMAGES);
  const [sectionVisibility, setSectionVisibility] = useState(DEFAULT_SECTION_VISIBILITY);
  const [footerNote, setFooterNote] = useState(
    'Phase 2 Integrated Clinic Website & Management Portal (Demo Data).',
  );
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
        if (data.content?.config) setConfig(data.content.config);
        if (data.content?.faqs) setFaqs(data.content.faqs);
        if (data.content?.images) setImages(data.content.images);
        if (data.content?.sectionVisibility) {
          setSectionVisibility({ ...DEFAULT_SECTION_VISIBILITY, ...data.content.sectionVisibility });
        }
        if (data.content?.footerNote) setFooterNote(data.content.footerNote);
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
        images,
        sectionVisibility,
        footerNote,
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
