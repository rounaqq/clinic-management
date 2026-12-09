import { CheckCircle2, Eye, Globe, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { DEFAULT_SECTION_VISIBILITY } from '../../context/useSiteData';
import { adminApi, type PublishedSiteContent, type SectionVisibilityConfig } from '../../services/adminApi';
import { formatDateTimeDdMmYyyy } from '../../utils/date';

type CmsTab = 'branding' | 'visibility' | 'about' | 'booking' | 'contact';

export function AdminContentPage() {
  const [content, setContent] = useState<PublishedSiteContent | null>(null);
  const [publishedAt, setPublishedAt] = useState('');
  const [activeTab, setActiveTab] = useState<CmsTab>('branding');
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .getContent()
      .then((res) => {
        setContent(res.content);
        setPublishedAt(res.publishedAt);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load website content.'))
      .finally(() => setLoading(false));
  }, []);

  async function handlePublish() {
    if (!content) return;
    setPublishing(true);
    setNotice('');
    setError('');
    try {
      const res = await adminApi.publishContent(content);
      setPublishedAt(res.publishedAt);
      setNotice('Website content published! Changes are now live on the public website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish content.');
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading Website Content CMS...
      </div>
    );
  }

  if (!content) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'No website content found.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#07162c]">
            Website Content Management (CMS)
          </h1>
          <p className="text-xs text-slate-500">
            Last published: {publishedAt ? formatDateTimeDdMmYyyy(publishedAt) : '—'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="outline" onClick={() => setShowPreview(true)}>
            <Eye className="h-4 w-4" />
            Preview Changes
          </Button>
          <Button onClick={handlePublish} disabled={publishing}>
            <Globe className="h-4 w-4" />
            {publishing ? 'Publishing...' : 'Publish Changes'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        {(
          [
            { id: 'branding', label: 'Branding, Hero & Images' },
            { id: 'visibility', label: 'Section Visibility' },
            { id: 'about', label: 'About Us & Why Choose CareNest' },
            { id: 'booking', label: 'Booking Steps, FAQs & Testimonials' },
            { id: 'contact', label: 'Contact Info & Footer' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#07162c] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
        {activeTab === 'branding' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-bold text-[#07162c]">
              Clinic Branding &amp; Hero Section
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600">Clinic Short Name</label>
                <input
                  value={content.config.shortName}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: { ...content.config, shortName: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Clinic Full Name</label>
                <input
                  value={content.config.name}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: { ...content.config, name: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Hero Eyebrow</label>
                <input
                  value={content.config.hero.eyebrow}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: {
                        ...content.config,
                        hero: { ...content.config.hero, eyebrow: e.target.value },
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Demo Banner Notice</label>
                <input
                  value={content.config.demoNotice}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: { ...content.config, demoNotice: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600">Hero Headline Lead</label>
                <input
                  value={content.config.hero.headlineLead}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: {
                        ...content.config,
                        hero: { ...content.config.hero, headlineLead: e.target.value },
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Highlighted Words</label>
                <input
                  value={content.config.hero.headlineHighlight}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: {
                        ...content.config,
                        hero: { ...content.config.hero, headlineHighlight: e.target.value },
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Hero Headline Tail</label>
                <input
                  value={content.config.hero.headlineTail}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: {
                        ...content.config,
                        hero: { ...content.config.hero, headlineTail: e.target.value },
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">Hero Subheadline</label>
              <textarea
                rows={2}
                value={content.config.hero.subheadline}
                onChange={(e) =>
                  setContent({
                    ...content,
                    config: {
                      ...content.config,
                      hero: { ...content.config.hero, subheadline: e.target.value },
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <h3 className="pt-2 font-display text-base font-bold text-[#07162c]">
              Website Images Paths
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600">Hero Background Image</label>
                <input
                  value={content.images.heroBackground}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      images: { ...content.images, heroBackground: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Why Choose 3D Image</label>
                <input
                  value={content.images.whyChoose3d}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      images: { ...content.images, whyChoose3d: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">About Us 3D Image</label>
                <input
                  value={content.images.about3d}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      images: { ...content.images, about3d: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Clinic Interior Image</label>
                <input
                  value={content.images.clinicInterior}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      images: { ...content.images, clinicInterior: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'visibility' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#07162c]">
              Homepage Section Visibility Controls
            </h2>
            <p className="text-xs text-slate-500">
              Toggle which sections appear on the public homepage when published.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  { key: 'specialities', label: 'Specialities & Services' },
                  { key: 'statsStrip', label: 'Trusted Stats Strip' },
                  { key: 'whyChooseUs', label: 'Why Choose CareNest' },
                  { key: 'featuredDoctors', label: 'Featured Physicians' },
                  { key: 'howItWorks', label: 'How It Works' },
                  { key: 'faqs', label: 'Frequently Asked Questions' },
                  { key: 'ctaBanner', label: 'Bottom CTA Banner' },
                ] as Array<{ key: keyof SectionVisibilityConfig; label: string }>
              ).map((sec) => {
                const vis = content.sectionVisibility ?? DEFAULT_SECTION_VISIBILITY;
                const enabled = vis[sec.key];
                return (
                  <label
                    key={sec.key}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-[#07162c] cursor-pointer"
                  >
                    <span>{sec.label}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          sectionVisibility: { ...vis, [sec.key]: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-bold text-[#07162c]">
              About Us &amp; Why Choose CareNest
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Mission Statement</label>
              <textarea
                rows={2}
                value={content.config.about.mission}
                onChange={(e) =>
                  setContent({
                    ...content,
                    config: {
                      ...content.config,
                      about: { ...content.config.about, mission: e.target.value },
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Vision Statement</label>
              <textarea
                rows={2}
                value={content.config.about.vision}
                onChange={(e) =>
                  setContent({
                    ...content,
                    config: {
                      ...content.config,
                      about: { ...content.config.about, vision: e.target.value },
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <h3 className="font-display text-base font-bold text-[#07162c]">
              Why Choose CareNest Cards
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {content.config.whyChooseUs.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-2">
                  <input
                    value={item.title}
                    onChange={(e) => {
                      const next = [...content.config.whyChooseUs];
                      next[idx] = { ...item, title: e.target.value };
                      setContent({
                        ...content,
                        config: { ...content.config, whyChooseUs: next },
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={item.description}
                    onChange={(e) => {
                      const next = [...content.config.whyChooseUs];
                      next[idx] = { ...item, description: e.target.value };
                      setContent({
                        ...content,
                        config: { ...content.config, whyChooseUs: next },
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'booking' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-[#07162c]">
                Booking Steps &amp; Checklist
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {content.config.bookingSteps.map((step, idx) => (
                  <div key={step.step} className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <span className="text-xs font-bold text-blue-600">Step {step.step}</span>
                    <input
                      value={step.title}
                      onChange={(e) => {
                        const next = [...content.config.bookingSteps];
                        next[idx] = { ...step, title: e.target.value };
                        setContent({
                          ...content,
                          config: { ...content.config, bookingSteps: next },
                        });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                    />
                    <textarea
                      rows={2}
                      value={step.description}
                      onChange={(e) => {
                        const next = [...content.config.bookingSteps];
                        next[idx] = { ...step, description: e.target.value };
                        setContent({
                          ...content,
                          config: { ...content.config, bookingSteps: next },
                        });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#07162c]">FAQs</h2>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setContent({
                      ...content,
                      faqs: [
                        ...content.faqs,
                        {
                          id: `faq-${Date.now()}`,
                          question: 'New FAQ Question',
                          answer: 'Answer text here.',
                        },
                      ],
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add FAQ
                </Button>
              </div>
              <div className="mt-3 space-y-3">
                {content.faqs.map((faq, idx) => (
                  <div key={faq.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...content.faqs];
                          next[idx] = { ...faq, question: e.target.value };
                          setContent({ ...content, faqs: next });
                        }}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setContent({
                            ...content,
                            faqs: content.faqs.filter((f) => f.id !== faq.id),
                          })
                        }
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...content.faqs];
                        next[idx] = { ...faq, answer: e.target.value };
                        setContent({ ...content, faqs: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[#07162c]">
                Testimonials (CMS)
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {content.testimonials.map((t, idx) => (
                  <div key={t.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <input
                      value={t.patientName}
                      onChange={(e) => {
                        const next = [...content.testimonials];
                        next[idx] = { ...t, patientName: e.target.value };
                        setContent({ ...content, testimonials: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                    />
                    <textarea
                      rows={2}
                      value={t.quote}
                      onChange={(e) => {
                        const next = [...content.testimonials];
                        next[idx] = { ...t, quote: e.target.value };
                        setContent({ ...content, testimonials: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-bold text-[#07162c]">
              Contact Information &amp; Footer
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600">Clinic Phone</label>
                <input
                  value={content.config.phone}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: { ...content.config, phone: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Contact Email</label>
                <input
                  value={content.config.email}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: { ...content.config, email: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600">Street Address</label>
                <input
                  value={content.config.address.street}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: {
                        ...content.config,
                        address: { ...content.config.address, street: e.target.value },
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600">Footer Description</label>
                <textarea
                  rows={2}
                  value={content.config.description}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      config: { ...content.config, description: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600">Footer Note</label>
                <input
                  value={content.footerNote}
                  onChange={(e) => setContent({ ...content, footerNote: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-sky-400/30 bg-[#050f1f] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Draft Preview
                </p>
                <h2 className="font-display text-lg font-bold text-white">
                  {content.config.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="rounded-lg border border-white/15 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
                <span className="inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] text-sky-200">
                  {content.config.hero.eyebrow}
                </span>
                <h3 className="mt-3 font-display text-2xl font-bold text-white">
                  {content.config.hero.headlineLead}{' '}
                  <span className="text-sky-400">{content.config.hero.headlineHighlight}</span>{' '}
                  {content.config.hero.headlineTail}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {content.config.hero.subheadline}
                </p>
              </div>

              <div className="grid gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-bold text-sky-300">Visible Homepage Sections</p>
                  <ul className="mt-2 space-y-1 text-slate-200">
                    {Object.entries(content.sectionVisibility ?? DEFAULT_SECTION_VISIBILITY).map(
                      ([k, v]) => (
                        <li key={k}>
                          {v ? '✓' : '✕'} {k}
                        </li>
                      ),
                    )}
                  </ul>
                </div>
                <div>
                  <p className="font-bold text-sky-300">Contact &amp; Footer</p>
                  <p className="mt-2 text-slate-200">{content.config.phone}</p>
                  <p className="text-slate-200">{content.config.email}</p>
                  <p className="mt-2 text-slate-400">{content.footerNote}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-4">
              <Button variant="outline" size="sm" onClick={() => setShowPreview(false)}>
                Close Preview
              </Button>
              <Button
                size="sm"
                disabled={publishing}
                onClick={() => {
                  setShowPreview(false);
                  void handlePublish();
                }}
              >
                <Globe className="h-4 w-4" />
                Publish Now
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

