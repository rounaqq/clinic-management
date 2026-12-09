import type { ClinicConfig } from '../types/clinic';

export const clinicConfig: ClinicConfig = {
  name: 'CareNest Medical Clinic',
  shortName: 'CareNest',
  tagline: 'Thoughtful Medicine. Effortless Care.',
  demoNotice: 'Demo Prototype — All doctors, schedules, and bookings use simulated sample data.',
  description:
    'A modern multi-speciality outpatient clinic bringing together six core medical departments, transparent consultation fees, and seamless online scheduling.',
  phone: '+91 90000 00000',
  emergencyPhone: '112',
  email: 'hello@carenest-demo.example',
  address: {
    street: 'Demo: CareNest Clinic, Boulevard Road, Dalgate',
    city: 'Srinagar',
    state: 'Jammu & Kashmir',
    zip: '190001',
  },
  hours: [
    { days: 'Monday – Friday', hours: '8:00 AM – 7:00 PM (IST)' },
    { days: 'Saturday', hours: '9:00 AM – 4:00 PM (IST)' },
    { days: 'Sunday', hours: 'Closed (Emergency Referral Line Active)' },
  ],
  stats: [
    {
      label: 'Clinic Hours',
      value: 'Mon–Sat',
      detail: 'Morning & evening outpatient slots',
    },
    {
      label: 'Online Confirmation',
      value: 'Instant',
      detail: 'Book directly with zero hold times',
    },
    {
      label: 'Dedicated Care',
      value: '1-on-1',
      detail: 'Focused physician consultations',
    },
    {
      label: 'Coordinated Care',
      value: 'All-in-One',
      detail: 'Seamless referrals across departments',
    },
  ],
  accreditations: [
    '6 Integrated Specialities',
    'Transparent Consultation Fees',
    'Same-Week Online Booking',
    'Demo Data Prototype',
  ],
  hero: {
    eyebrow: 'CareNest Multi-Speciality Clinic',
    headline: 'Modern healthcare designed around clarity, comfort, and your schedule.',
    headlineLead: 'Modern healthcare designed around',
    headlineHighlight: 'clarity, comfort,',
    headlineTail: 'and your schedule.',
    subheadline:
      'From General Medicine and Cardiology to Dermatology, Orthopaedics, Physiotherapy, and Dentistry—connect with trusted specialists and book your visit in minutes.',
    primaryCta: 'Book Appointment',
    secondaryCta: 'Meet Our Doctors',
    trustIndicators: [
      {
        title: 'Same-Week Visits',
        subtitle: 'Mon–Sat Outpatient Hours',
        icon: 'Clock',
      },
      {
        title: 'On-Site Diagnostics',
        subtitle: 'ECG & Rapid Lab Screening',
        icon: 'Microscope',
      },
      {
        title: 'Upfront Pricing',
        subtitle: 'Clear Consultation Fees',
        icon: 'ShieldCheck',
      },
    ],
  },
  bookingChecklist: {
    title: 'Book Your Visit in Minutes:',
    items: ['Choose a Doctor', 'Select Date & Time', 'Confirm Booking'],
  },
  whyChooseUs: [
    {
      title: 'Unhurried Specialist Visits',
      description:
        '30- to 45-minute appointments so your physician can listen carefully and explain every option.',
      icon: 'Clock',
    },
    {
      title: 'Six Specialities Under One Roof',
      description:
        'Coordinated care across General Medicine, Dermatology, Cardiology, Orthopaedics, Physiotherapy, and Dentistry.',
      icon: 'HeartHandshake',
    },
    {
      title: 'Evidence-Based Diagnostics',
      description:
        'Modern screening protocols, clear clinical guidance, and coordinated follow-up plans.',
      icon: 'Microscope',
    },
    {
      title: 'Transparent Upfront Fees',
      description:
        'Every doctor profile and service lists clear consultation fees before you confirm your slot.',
      icon: 'ShieldCheck',
    },
  ],
  bookingSteps: [
    {
      step: '01',
      title: 'Choose Speciality or Doctor',
      description: 'Filter by medical department or pick your preferred specialist.',
    },
    {
      step: '02',
      title: 'Pick Date & Open Slot',
      description: 'View real-time demo availability and select a convenient time.',
    },
    {
      step: '03',
      title: 'Enter & Review Details',
      description: 'Provide basic visit details and double-check your booking summary.',
    },
    {
      step: '04',
      title: 'Instant Confirmation',
      description: 'Receive your simulated booking reference number immediately.',
    },
  ],
  about: {
    mission:
      'To deliver thoughtful, evidence-based medical care in a calm environment where every patient feels heard, informed, and respected.',
    vision:
      'A connected outpatient clinic where six core specialities and modern digital scheduling work together seamlessly.',
    story: [
      'CareNest was conceived to replace rushed, fragmented clinic visits with a calm, coordinated healthcare experience. Patients deserve clear pricing, accessible specialists, and scheduling that respects their time.',
      'Our multi-speciality team brings together General Medicine, Dermatology, Cardiology, Orthopaedics, Physiotherapy, and Dentistry in one modern facility—allowing seamless referrals and unified care.',
      'This Phase 1 web experience showcases our patient-facing website and simulated appointment booking flow, architected to connect directly to the CareNest Clinic Management Dashboard in upcoming phases.',
    ],
    values: [
      {
        title: 'Unhurried Consultations',
        description:
          'Generous appointment windows so every question is answered without rush.',
        icon: 'Clock',
      },
      {
        title: 'Evidence-Based Precision',
        description:
          'Up-to-date clinical protocols across all six outpatient departments.',
        icon: 'Microscope',
      },
      {
        title: 'Whole-Person Empathy',
        description:
          'We treat people, not charts—tailoring care plans to your lifestyle and goals.',
        icon: 'HeartHandshake',
      },
      {
        title: 'Transparent Care',
        description:
          'Clear consultation fees and upfront visit expectations from the start.',
        icon: 'ShieldCheck',
      },
    ],
  },
};
