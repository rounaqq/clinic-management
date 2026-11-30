import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Button } from '../components/ui/Button';
import { useSiteData } from '../context/useSiteData';
import { clinicService } from '../services/clinicService';

export function ContactPage() {
  const { config: clinic, images } = useSiteData();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await clinicService.submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject,
        message: message.trim(),
      });
      setTicketId(result.ticketId);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-fade-in-up">
      <section className="bg-gradient-to-b from-[#071426] via-[#0b1f3b] to-[#102b52] py-14 text-white sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="mb-3 inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
            Contact Us (Demo)
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Get in touch with CareNest
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">
            Have a question about our six specialities, clinic hours, or appointment scheduling?
            Send our clinic desk a message below.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Info Cards */}
        <div className="space-y-6 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
            <img
              src={images.clinicInterior}
              alt="CareNest modern outpatient clinic reception lounge"
              className="aspect-[16/10] w-full rounded-xl object-cover"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-clinic-primary">
              Clinic Details
            </h2>
            <ul className="mt-5 space-y-4 text-sm text-slate-700">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="font-semibold text-slate-900">Address</p>
                  <p className="text-slate-600">
                    {clinic.address.street}, {clinic.address.city}, {clinic.address.state}{' '}
                    {clinic.address.zip}
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="font-semibold text-slate-900">Phone</p>
                  <p className="text-slate-600">{clinic.phone}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="font-semibold text-slate-900">Email</p>
                  <p className="text-slate-600">{clinic.email}</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-clinic-primary">
              <Clock className="h-5 w-5 text-blue-600" />
              Opening Hours
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              {clinic.hours.map((item) => (
                <li key={item.days} className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-none">
                  <span className="font-medium text-slate-900">{item.days}</span>
                  <span className="text-slate-600 text-right">{item.hours}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="font-display text-2xl font-bold text-clinic-primary">
              Send a Message
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Demo contact desk — please do not submit sensitive personal health information.
            </p>

            {ticketId ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-emerald-950">
                      Message Received
                    </h3>
                    <p className="mt-1 text-sm text-emerald-800">
                      Reference ID: <strong className="font-mono">{ticketId}</strong>. Thank you for
                      testing the CareNest contact form.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => setTicketId(null)}
                    >
                      Send Another Message
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                {error && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {error}
                  </p>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-semibold text-slate-800">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-semibold text-slate-800">
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-phone" className="block text-sm font-semibold text-slate-800">
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(555) 000-0000"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-semibold text-slate-800">
                      Topic
                    </label>
                    <select
                      id="contact-subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                    >
                      <option>General Inquiry</option>
                      <option>Appointment Question</option>
                      <option>Billing &amp; Consultation Fees</option>
                      <option>Feedback</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-semibold text-slate-800">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our clinic desk help you?"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                  />
                </div>

                <Button type="submit" disabled={submitting} size="lg">
                  <Send className="h-4 w-4" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

