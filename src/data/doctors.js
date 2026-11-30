export const doctorsData = [
    {
        id: 'doc-marcus-chen',
        slug: 'dr-marcus-chen',
        name: 'Dr. Marcus Chen',
        title: 'Senior General Physician (Demo Profile)',
        specialty: 'General Medicine',
        qualifications: 'MBBS, MD (Internal Medicine)',
        experienceYears: 11,
        rating: 4.9,
        reviewCount: 214,
        consultationFee: 120,
        languages: ['English', 'Mandarin'],
        education: [
            'MD in Internal Medicine, Stanford Medical Center (Demo)',
            'MBBS, National University Health System (Demo)',
        ],
        certifications: [
            'Board Certified in General & Internal Medicine',
            'Certified Preventive & Lifestyle Medicine Physician',
        ],
        shortBio: 'Focused on preventive primary care, metabolic wellness, and long-term chronic condition management.',
        fullBio: 'Dr. Marcus Chen leads General Medicine at CareNest. Known for his calm, thorough communication style, he partners with patients to build practical, evidence-based health plans.',
        serviceIds: ['srv-general-medicine'],
        availability: [
            {
                day: 'Mon',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '10:30 AM', available: false },
                    { time: '01:30 PM', available: true },
                    { time: '03:30 PM', available: true },
                ],
            },
            {
                day: 'Tue',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '11:00 AM', available: true },
                    { time: '02:00 PM', available: false },
                    { time: '04:00 PM', available: true },
                ],
            },
            {
                day: 'Wed',
                slots: [
                    { time: '09:30 AM', available: true },
                    { time: '11:30 AM', available: true },
                    { time: '02:30 PM', available: true },
                ],
            },
            {
                day: 'Thu',
                slots: [
                    { time: '09:00 AM', available: false },
                    { time: '10:30 AM', available: true },
                    { time: '03:00 PM', available: true },
                ],
            },
            {
                day: 'Fri',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '11:00 AM', available: true },
                    { time: '02:00 PM', available: true },
                ],
            },
            {
                day: 'Sat',
                slots: [
                    { time: '09:30 AM', available: true },
                    { time: '11:00 AM', available: false },
                ],
            },
        ],
        avatarTheme: {
            bg: 'from-[#0f2942] to-[#134e4a]',
            initials: 'MC',
            gender: 'male',
        },
        featured: true,
        acceptingNewPatients: true,
    },
    {
        id: 'doc-sophia-alvarez',
        slug: 'dr-sophia-alvarez',
        name: 'Dr. Sophia Alvarez',
        title: 'Consultant Dermatologist (Demo Profile)',
        specialty: 'Dermatology',
        qualifications: 'MD, FAAD (Dermatology)',
        experienceYears: 9,
        rating: 4.9,
        reviewCount: 168,
        consultationFee: 150,
        languages: ['English', 'Spanish'],
        education: [
            'MD, Columbia University College of Physicians (Demo)',
            'Dermatology Residency, NYU Medical Center (Demo)',
        ],
        certifications: [
            'Board Certified in Clinical Dermatology',
            'Fellow, Academy of Dermatology',
        ],
        shortBio: 'Specializing in skin cancer screening, acne, eczema, and gentle barrier-first dermatology.',
        fullBio: 'Dr. Sophia Alvarez combines precision dermoscopy with compassionate clinical care for patients of all skin types, focusing on early detection and sustainable skin health.',
        serviceIds: ['srv-dermatology'],
        availability: [
            {
                day: 'Mon',
                slots: [
                    { time: '10:00 AM', available: true },
                    { time: '11:30 AM', available: true },
                    { time: '02:30 PM', available: false },
                ],
            },
            {
                day: 'Tue',
                slots: [
                    { time: '09:30 AM', available: true },
                    { time: '11:00 AM', available: false },
                    { time: '02:00 PM', available: true },
                    { time: '04:00 PM', available: true },
                ],
            },
            {
                day: 'Wed',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '10:30 AM', available: true },
                    { time: '01:30 PM', available: true },
                ],
            },
            {
                day: 'Thu',
                slots: [
                    { time: '10:00 AM', available: true },
                    { time: '02:00 PM', available: true },
                    { time: '03:30 PM', available: false },
                ],
            },
            {
                day: 'Fri',
                slots: [
                    { time: '09:30 AM', available: true },
                    { time: '11:00 AM', available: true },
                ],
            },
        ],
        avatarTheme: {
            bg: 'from-[#0d9488] to-[#0f2942]',
            initials: 'SA',
            gender: 'female',
        },
        featured: true,
        acceptingNewPatients: true,
    },
    {
        id: 'doc-elena-rostova',
        slug: 'dr-elena-rostova',
        name: 'Dr. Elena Rostova',
        title: 'Lead Cardiologist (Demo Profile)',
        specialty: 'Cardiology',
        qualifications: 'MD, DM (Cardiology), FACC',
        experienceYears: 14,
        rating: 5.0,
        reviewCount: 192,
        consultationFee: 200,
        languages: ['English', 'Spanish'],
        education: [
            'MD, Johns Hopkins School of Medicine (Demo)',
            'Cardiology Fellowship, Cleveland Heart Institute (Demo)',
        ],
        certifications: [
            'Board Certified in Cardiovascular Disease',
            'Fellow of the College of Cardiology',
        ],
        shortBio: 'Preventive cardiologist specializing in hypertension, lipid management, and non-invasive diagnostics.',
        fullBio: 'Dr. Elena Rostova directs CareNest’s preventive cardiology service, helping patients detect cardiovascular risk early and manage heart health with clarity.',
        serviceIds: ['srv-cardiology'],
        availability: [
            {
                day: 'Mon',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '10:30 AM', available: true },
                    { time: '02:00 PM', available: false },
                    { time: '03:30 PM', available: true },
                ],
            },
            {
                day: 'Tue',
                slots: [
                    { time: '09:30 AM', available: false },
                    { time: '11:00 AM', available: true },
                    { time: '02:30 PM', available: true },
                ],
            },
            {
                day: 'Wed',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '11:00 AM', available: true },
                    { time: '03:00 PM', available: true },
                ],
            },
            {
                day: 'Thu',
                slots: [
                    { time: '10:00 AM', available: true },
                    { time: '11:30 AM', available: false },
                    { time: '03:00 PM', available: true },
                ],
            },
            {
                day: 'Fri',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '01:30 PM', available: true },
                ],
            },
        ],
        avatarTheme: {
            bg: 'from-[#115e59] to-[#0f2942]',
            initials: 'ER',
            gender: 'female',
        },
        featured: true,
        acceptingNewPatients: true,
    },
    {
        id: 'doc-david-okafor',
        slug: 'dr-david-okafor',
        name: 'Dr. David Okafor',
        title: 'Consultant Orthopaedic Specialist (Demo Profile)',
        specialty: 'Orthopaedics',
        qualifications: 'MBBS, MS (Orthopaedics)',
        experienceYears: 12,
        rating: 4.9,
        reviewCount: 154,
        consultationFee: 180,
        languages: ['English', 'French'],
        education: [
            'MS in Orthopaedics, University of Pennsylvania (Demo)',
            'Sports & Joint Preservation Fellowship (Demo)',
        ],
        certifications: [
            'Board Certified in Orthopaedic Surgery & Sports Medicine',
            'Musculoskeletal Ultrasound Specialist',
        ],
        shortBio: 'Joint preservation and sports injury specialist focused on restoring pain-free movement.',
        fullBio: 'Dr. David Okafor evaluates knee, shoulder, hip, and spine conditions, emphasizing accurate diagnosis and conservative, mobility-first recovery.',
        serviceIds: ['srv-orthopaedics'],
        availability: [
            {
                day: 'Mon',
                slots: [
                    { time: '10:00 AM', available: true },
                    { time: '11:30 AM', available: false },
                    { time: '02:00 PM', available: true },
                ],
            },
            {
                day: 'Wed',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '10:30 AM', available: true },
                    { time: '01:30 PM', available: true },
                    { time: '03:30 PM', available: false },
                ],
            },
            {
                day: 'Thu',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '11:00 AM', available: true },
                    { time: '02:30 PM', available: true },
                ],
            },
            {
                day: 'Sat',
                slots: [
                    { time: '10:00 AM', available: true },
                    { time: '11:30 AM', available: true },
                ],
            },
        ],
        avatarTheme: {
            bg: 'from-[#1e3a5f] to-[#0f766e]',
            initials: 'DO',
            gender: 'male',
        },
        featured: false,
        acceptingNewPatients: true,
    },
    {
        id: 'doc-liam-patel',
        slug: 'dr-liam-patel',
        name: 'Dr. Liam Patel',
        title: 'Lead Physiotherapist (Demo Profile)',
        specialty: 'Physiotherapy',
        qualifications: 'BPT, MPT (Musculoskeletal & Sports)',
        experienceYears: 8,
        rating: 4.9,
        reviewCount: 141,
        consultationFee: 110,
        languages: ['English', 'Hindi', 'Gujarati'],
        education: [
            'Master of Physiotherapy, University of Melbourne (Demo)',
            'Bachelor of Physiotherapy, Apollo Institute (Demo)',
        ],
        certifications: [
            'Certified Manual & Dry Needling Therapist',
            'Post-Operative & Sports Rehab Specialist',
        ],
        shortBio: 'Hands-on rehabilitation specialist helping patients recover strength, posture, and mobility.',
        fullBio: 'Dr. Liam Patel works closely with our Orthopaedic department to deliver structured, one-on-one rehabilitation programs tailored to daily life and sport.',
        serviceIds: ['srv-physiotherapy'],
        availability: [
            {
                day: 'Mon',
                slots: [
                    { time: '08:30 AM', available: true },
                    { time: '10:00 AM', available: true },
                    { time: '01:00 PM', available: false },
                    { time: '04:00 PM', available: true },
                ],
            },
            {
                day: 'Tue',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '11:30 AM', available: true },
                    { time: '03:00 PM', available: true },
                ],
            },
            {
                day: 'Thu',
                slots: [
                    { time: '09:00 AM', available: false },
                    { time: '11:00 AM', available: true },
                    { time: '02:00 PM', available: true },
                ],
            },
            {
                day: 'Fri',
                slots: [
                    { time: '09:30 AM', available: true },
                    { time: '11:30 AM', available: true },
                    { time: '03:00 PM', available: true },
                ],
            },
            {
                day: 'Sat',
                slots: [
                    { time: '09:30 AM', available: true },
                    { time: '11:00 AM', available: true },
                ],
            },
        ],
        avatarTheme: {
            bg: 'from-[#0f766e] to-[#1e293b]',
            initials: 'LP',
            gender: 'male',
        },
        featured: false,
        acceptingNewPatients: true,
    },
    {
        id: 'doc-claire-bennett',
        slug: 'dr-claire-bennett',
        name: 'Dr. Claire Bennett',
        title: 'Senior Dental Surgeon (Demo Profile)',
        specialty: 'Dentistry',
        qualifications: 'BDS, DDS (Restorative Dentistry)',
        experienceYears: 10,
        rating: 5.0,
        reviewCount: 179,
        consultationFee: 130,
        languages: ['English'],
        education: [
            'DDS, University of Michigan School of Dentistry (Demo)',
            'Residency in Restorative & Preventive Dentistry (Demo)',
        ],
        certifications: [
            'Licensed Dental Surgeon',
            'Member, Academy of General Dentistry',
        ],
        shortBio: 'Gentle preventive and restorative dentist dedicated to anxiety-free oral healthcare.',
        fullBio: 'Dr. Claire Bennett focuses on comfortable, conservative dentistry—from routine exams and ultrasonic cleanings to natural-looking restorations.',
        serviceIds: ['srv-dentistry'],
        availability: [
            {
                day: 'Tue',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '10:30 AM', available: true },
                    { time: '02:00 PM', available: false },
                    { time: '03:30 PM', available: true },
                ],
            },
            {
                day: 'Wed',
                slots: [
                    { time: '09:30 AM', available: true },
                    { time: '11:30 AM', available: true },
                    { time: '02:30 PM', available: true },
                ],
            },
            {
                day: 'Thu',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '10:30 AM', available: false },
                    { time: '01:30 PM', available: true },
                ],
            },
            {
                day: 'Fri',
                slots: [
                    { time: '09:00 AM', available: true },
                    { time: '11:00 AM', available: true },
                ],
            },
            {
                day: 'Sat',
                slots: [
                    { time: '09:30 AM', available: true },
                    { time: '11:00 AM', available: true },
                ],
            },
        ],
        avatarTheme: {
            bg: 'from-[#0f2942] to-[#0d9488]',
            initials: 'CB',
            gender: 'female',
        },
        featured: false,
        acceptingNewPatients: true,
    },
];
