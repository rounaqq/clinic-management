import type { FAQItem } from '../types/clinic';

export const faqsData: FAQItem[] = [
  {
    id: 'faq-1',
    question: 'How does appointment booking work on CareNest?',
    answer:
      'Select your preferred speciality or doctor, choose an available date and time slot, enter your basic visit details, review your summary, and confirm. You will receive an instant simulated booking reference number.',
  },
  {
    id: 'faq-2',
    question: 'Is this a live clinic or a prototype demonstration?',
    answer:
      'This is Phase 1 of the CareNest Clinic Management System. All doctors, schedules, fees, and appointment confirmations shown here are demo data for prototype testing—no real patient data is stored.',
  },
  {
    id: 'faq-3',
    question: 'What specialities are available at CareNest?',
    answer:
      'CareNest brings together six outpatient departments: General Medicine, Dermatology, Cardiology, Orthopaedics, Physiotherapy, and Dentistry.',
  },
  {
    id: 'faq-4',
    question: 'What happens if a time slot is marked unavailable?',
    answer:
      'Unavailable slots are clearly disabled in the scheduler so you cannot double-book. Simply pick another open time slot or choose an adjacent day.',
  },
  {
    id: 'faq-5',
    question: 'Are consultation fees shown upfront?',
    answer:
      'Yes. Every doctor profile and speciality card displays the standard consultation fee and expected visit duration before you confirm your appointment.',
  },
];

