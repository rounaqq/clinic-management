import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteData } from '../context/useSiteData';
import { seoForPath } from '../data/siteContent';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

/**
 * Applies the CMS-managed SEO title, meta description and social-share image to
 * the document head for the current public route. Editing these values in the
 * admin Website Content editor updates them on the public site without a redeploy.
 */
export function SeoHead() {
  const { pathname } = useLocation();
  const { seo } = useSiteData();

  useEffect(() => {
    const page = seoForPath(seo, pathname);
    document.title = page.title ? `${page.title} | ${seo.titleSuffix}` : seo.titleSuffix;
    upsertMeta('name', 'description', page.description);
    upsertMeta('property', 'og:title', page.title || seo.titleSuffix);
    upsertMeta('property', 'og:description', page.description);
    if (seo.shareImage) {
      upsertMeta('property', 'og:image', seo.shareImage);
    }
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', page.title || seo.titleSuffix);
    upsertMeta('name', 'twitter:description', page.description);
  }, [pathname, seo]);

  return null;
}
