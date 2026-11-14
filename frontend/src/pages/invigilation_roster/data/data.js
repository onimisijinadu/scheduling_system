export const invigilation_assignments = [
  {
    id: 1,
    course_code: "CSC 301",
    course_title: "Advanced Algorithms",
    exam_date: "Mon, Nov 10",
    level: "300",
    hall_name: "PTF Hall A",
    exam_capcity: "150",
    session: "Morning",
    session_time: "08:30 AM - 11:30 AM",
    lecturers: [
      {
        full_name: "Dr. Sani A.",
        is_Lead: true,
      },
      {
        full_name: "Mal. Kabir I..",
        is_Lead: false,
      },
      {
        full_name: "Fatima U.",
        is_Lead: false,
      },
    ],
  },
  {
    id: 2,
    course_code: "SWE 202",
    course_title: "Software Architecture",
    exam_date: "Mon, Nov 10",
    level: "200",
    hall_name: "ETF Lecture Theatre 1",
    exam_capcity: "200",
    session: "Afternoon",
    session_time: "01:30 PM - 04:30 PM",
    lecturers: [
      {
        full_name: "Prof. M. Bello",
        is_Lead: true,
      },
      {
        full_name: "Dr. Amina A.",
        is_Lead: false,
      },
      {
        full_name: "Aliyu T.",
        is_Lead: false,
      },
    ],
  },
  {
    id: 3,
    course_code: "CYB 305",
    course_title: "Network Security & Cryptography",
    exam_date: "Tue, Nov 11",
    level: "300",
    hall_name: "Musa Abdullahi Aud.",
    exam_capcity: "150",
    session: "Morning",
    session_time: "08:30 AM - 11:30 AM",
    lecturers: [
      {
        full_name: "Dr. S. Umar",
        is_Lead: true,
      },
      {
        full_name: "Engr. Bashir M.",
        is_Lead: false,
      },
    ],
  },
  {
    id: 4,
    course_code: "CSC 101",
    course_title: "Intro to Computing",
    exam_date: "Tue, Nov 11",
    level: "100",
    hall_name: "Old Campus Hall B",
    exam_capcity: "300",
    session: "Afternoon",
    session_time: "01:30 PM - 04:30 PM",
    lecturers: [
      {
        full_name: "Dr. A. Ibrahim",
        is_Lead: true,
      },
      {
        full_name: "Engr. Bashir M.",
        is_Lead: false,
      },
      {
        full_name: "Engr. Bashir M.",
        is_Lead: false,
      },
      {
        full_name: "Engr. Bashir M.",
        is_Lead: false,
      },
    ],
  },
  {
    id: 5,
    course_code: "ITC 204",
    course_title: "Web Systems & Technologies",
    exam_date: "Wed, Nov 12",
    level: "200",
    hall_name: "CS Lab A",
    exam_capcity: "90",
    session: "Morning",
    session_time: "08:30 AM - 11:30 AM",
    lecturers: [
      {
        full_name: "Ms. Fatima Ibrahim",
        is_Lead: true,
      },
      {
        full_name: "Bello K.",
        is_Lead: false,
      },
    ],
  },
  {
    id: 7,
    course_code: "SWE 310",
    course_title: "Enterprise Database Systems",
    exam_date: "Wed, Nov 12",
    level: "300",
    hall_name: "Seminar room 204",
    exam_capcity: "100",
    session: "Afternoon",
    session_time: "01:30 PM - 04:30 PM",
    lecturers: [
      {
        full_name: "Prof. Abdullahi Musa",
        is_Lead: true,
      },
      {
        full_name: "Aisha D.",
        is_Lead: false,
      },
    ],
  },
];

export const exam_schedules = [
  {
    id: 1,
    course_id: 2,
    day_number: 3,
    exam_date: 11112026,
    session_time: "7:00 Am - 9:00 Am",
    venue_summary: "",
    lead_invigilator_id: 2,
  },
];
