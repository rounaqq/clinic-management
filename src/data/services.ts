import type { Service } from '../types/clinic';

export const servicesData: Service[] = [
  {
    id: 'srv-general-medicine',
    slug: 'general-medicine-consultation',
    name: 'Comprehensive Primary Care & Physicals',
    category: 'General Medicine',
    shortDescription:
      'Preventive health checkups, chronic condition management, and same-week acute consultations.',
    fullDescription:
      'An unhurried consultation covering preventive screenings, metabolic health, blood pressure management, and personalized wellness guidance.',
    durationMinutes: 30,
    price: 600,
    featured: true,
    highlights: [
      'Comprehensive health & lifestyle review',
      'Blood pressure, metabolic & lab screening coordination',
      'Personalized preventive care plan',
    ],
    iconName: 'Stethoscope',
  },
  {
    id: 'srv-dermatology',
    slug: 'clinical-dermatology-skin-check',
    name: 'Clinical Dermatology & Skin Screening',
    category: 'Dermatology',
    shortDescription:
      'Full-body mole mapping, acne, eczema, rosacea, and evidence-based skin health treatments.',
    fullDescription:
      'Thorough dermatological evaluation using modern dermoscopy for early detection, chronic skin condition care, and tailored skincare regimens.',
    durationMinutes: 30,
    price: 800,
    featured: true,
    highlights: [
      'Digital dermoscopy mole & lesion check',
      'Custom treatment for acne, eczema & psoriasis',
      'Preventive sun-damage guidance',
    ],
    iconName: 'Sparkles',
  },
  {
    id: 'srv-cardiology',
    slug: 'preventive-cardiology-evaluation',
    name: 'Preventive Cardiology & Heart Health',
    category: 'Cardiology',
    shortDescription:
      'Targeted cardiovascular risk assessment, ECG interpretation, and hypertension management.',
    fullDescription:
      'Specialized heart health consultation for patients managing blood pressure, cholesterol, palpitations, or preventive cardiovascular screening.',
    durationMinutes: 40,
    price: 1200,
    featured: true,
    highlights: [
      '12-lead ECG & rhythm evaluation',
      'Lipid & cardiovascular risk profiling',
      'Long-term heart health & medication plan',
    ],
    iconName: 'HeartPulse',
  },
  {
    id: 'srv-orthopaedics',
    slug: 'orthopaedic-joint-spine-consult',
    name: 'Orthopaedic Joint & Spine Consultation',
    category: 'Orthopaedics',
    shortDescription:
      'Evaluation for joint pain, sports injuries, fractures, and non-surgical mobility restoration.',
    fullDescription:
      'Focused musculoskeletal assessment to diagnose knee, shoulder, hip, or back pain and build a structured recovery roadmap.',
    durationMinutes: 35,
    price: 1000,
    featured: true,
    highlights: [
      'Joint range-of-motion & stability exam',
      'Imaging review & conservative care options',
      'Coordinated physiotherapy referral',
    ],
    iconName: 'Bone',
  },
  {
    id: 'srv-physiotherapy',
    slug: 'physiotherapy-rehab-session',
    name: 'Physiotherapy & Functional Rehab',
    category: 'Physiotherapy',
    shortDescription:
      'Hands-on manual therapy, posture correction, and guided post-injury rehabilitation.',
    fullDescription:
      'One-on-one movement assessment and targeted rehabilitation exercises designed to relieve pain, restore strength, and prevent re-injury.',
    durationMinutes: 45,
    price: 500,
    featured: true,
    highlights: [
      'Biomechanical & posture assessment',
      'Manual therapy & mobility drills',
      'Custom home exercise program',
    ],
    iconName: 'Activity',
  },
  {
    id: 'srv-dentistry',
    slug: 'preventive-restorative-dentistry',
    name: 'Preventive & Restorative Dentistry',
    category: 'Dentistry',
    shortDescription:
      'Gentle dental exams, digital cleanings, fillings, and cosmetic smile consultations.',
    fullDescription:
      'Comprehensive oral health care combining gentle preventive hygiene, digital diagnostics, and conservative restorative dentistry.',
    durationMinutes: 40,
    price: 700,
    featured: true,
    highlights: [
      'Comprehensive oral & gum health exam',
      'Gentle ultrasonic cleaning & polishing',
      'Clear, itemized treatment options',
    ],
    iconName: 'Smile',
  },
];
