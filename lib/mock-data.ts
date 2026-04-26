import type { 
  User, 
  Complaint, 
  Announcement, 
  Outpass, 
  Visitor, 
  HealthReport, 
  Feedback,
  EmergencyAlert,
  DashboardStats 
} from './types';

// Current user (student)
export const currentUser: User = {
  id: 'user-1',
  name: 'Lahari Kalluru',
  email: 'lahari_kalluru@srmap.edu.in',
  role: 'student',
  roomNumber: 'A-204',
  phone: '+91 9876543210',
  createdAt: new Date('2024-01-15'),
};

// Warden user
export const wardenUser: User = {
  id: 'warden-1',
  name: 'Dr. Priya Sharma',
  email: 'priya.sharma@srmap.edu.in',
  role: 'warden',
  phone: '+91 9876543211',
  createdAt: new Date('2023-06-01'),
};

// Mock complaints
export const mockComplaints: Complaint[] = [
  {
    id: 'comp-1',
    userId: 'user-1',
    userName: 'Lahari Kalluru',
    roomNumber: 'A-204',
    category: 'water',
    title: 'No hot water in bathroom',
    description: 'The hot water geyser in our floor bathroom has not been working for the past 3 days. It is very difficult to manage without hot water in the morning.',
    status: 'in-progress',
    priority: 'high',
    isAnonymous: false,
    createdAt: new Date('2024-03-15T10:30:00'),
    updatedAt: new Date('2024-03-16T09:00:00'),
    response: 'Maintenance team has been notified. They will fix it by tomorrow.',
  },
  {
    id: 'comp-2',
    userId: 'user-2',
    roomNumber: 'B-105',
    category: 'food',
    title: 'Food quality issue',
    description: 'The dinner served yesterday was undercooked and several students experienced stomach issues.',
    status: 'pending',
    priority: 'urgent',
    isAnonymous: true,
    createdAt: new Date('2024-03-17T08:00:00'),
    updatedAt: new Date('2024-03-17T08:00:00'),
  },
  {
    id: 'comp-3',
    userId: 'user-1',
    userName: 'Lahari Kalluru',
    roomNumber: 'A-204',
    category: 'cleaning',
    title: 'Bathroom cleaning not done',
    description: 'The common bathroom on the second floor has not been cleaned for two days.',
    status: 'resolved',
    priority: 'medium',
    isAnonymous: false,
    createdAt: new Date('2024-03-10T14:00:00'),
    updatedAt: new Date('2024-03-11T16:00:00'),
    resolvedAt: new Date('2024-03-11T16:00:00'),
    response: 'Issue has been resolved. Regular cleaning schedule has been reinforced.',
  },
  {
    id: 'comp-4',
    userId: 'user-3',
    userName: 'Sneha Reddy',
    roomNumber: 'C-301',
    category: 'electricity',
    title: 'Frequent power cuts in room',
    description: 'My room experiences power cuts multiple times a day, affecting studies.',
    status: 'pending',
    priority: 'high',
    isAnonymous: false,
    createdAt: new Date('2024-03-17T11:00:00'),
    updatedAt: new Date('2024-03-17T11:00:00'),
  },
  {
    id: 'comp-5',
    userId: 'user-4',
    roomNumber: 'A-108',
    category: 'security',
    title: 'CCTV not working near entrance',
    description: 'The CCTV camera near the main entrance has been non-functional for a week.',
    status: 'in-progress',
    priority: 'urgent',
    isAnonymous: true,
    createdAt: new Date('2024-03-16T20:00:00'),
    updatedAt: new Date('2024-03-17T10:00:00'),
    response: 'Security team is working on it. Temporary camera has been installed.',
  },
];

// Mock announcements
export const mockAnnouncements: Announcement[] = [
  {
    id: 'ann-1',
    title: 'Hostel Day Celebration',
    content: 'We are excited to announce the Annual Hostel Day celebration on March 25th. All students are invited to participate in various cultural activities and competitions. Registration starts from tomorrow.',
    type: 'event',
    priority: 'important',
    createdBy: 'Dr. Priya Sharma',
    createdAt: new Date('2024-03-17T09:00:00'),
    isPinned: true,
  },
  {
    id: 'ann-2',
    title: 'Water Supply Interruption',
    content: 'Due to maintenance work on the main water pipeline, water supply will be interrupted on March 20th from 10 AM to 4 PM. Please store water accordingly.',
    type: 'maintenance',
    priority: 'urgent',
    createdBy: 'Hostel Administration',
    createdAt: new Date('2024-03-16T15:00:00'),
    isPinned: true,
  },
  {
    id: 'ann-3',
    title: 'New Mess Timings',
    content: 'Starting from April 1st, the mess timings will be revised. Breakfast: 7:00 AM - 9:00 AM, Lunch: 12:30 PM - 2:30 PM, Dinner: 7:30 PM - 9:30 PM.',
    type: 'general',
    priority: 'normal',
    createdBy: 'Hostel Administration',
    createdAt: new Date('2024-03-15T12:00:00'),
    isPinned: false,
  },
  {
    id: 'ann-4',
    title: 'Fire Drill Tomorrow',
    content: 'A mandatory fire drill will be conducted tomorrow at 3 PM. All students must participate and follow the instructions of the safety officers.',
    type: 'emergency',
    priority: 'urgent',
    createdBy: 'Safety Committee',
    createdAt: new Date('2024-03-17T14:00:00'),
    isPinned: true,
  },
];

// Mock outpasses
export const mockOutpasses: Outpass[] = [
  {
    id: 'out-1',
    userId: 'user-1',
    userName: 'Lahari Kalluru',
    roomNumber: 'A-204',
    destination: 'Home - Hyderabad',
    purpose: 'Weekend visit to family',
    departureDate: new Date('2024-03-22'),
    departureTime: '10:00',
    returnDate: new Date('2024-03-24'),
    returnTime: '18:00',
    emergencyContact: '+91 9876543212',
    status: 'approved',
    createdAt: new Date('2024-03-17T10:00:00'),
    approvedBy: 'Dr. Priya Sharma',
    approvedAt: new Date('2024-03-17T14:00:00'),
  },
  {
    id: 'out-2',
    userId: 'user-1',
    userName: 'Lahari Kalluru',
    roomNumber: 'A-204',
    destination: 'City Mall',
    purpose: 'Shopping for essentials',
    departureDate: new Date('2024-03-18'),
    departureTime: '14:00',
    returnDate: new Date('2024-03-18'),
    returnTime: '20:00',
    emergencyContact: '+91 9876543212',
    status: 'pending',
    createdAt: new Date('2024-03-17T16:00:00'),
  },
];

// Mock visitors (fallback demos only; warden UI uses Supabase)
export const mockVisitors: Visitor[] = [
  {
    id: "vis-1",
    name: "Rajesh Kalluru",
    phone: "+91 9876543213",
    purpose: "Parent visit",
    studentName: "Lahari Kalluru",
    roomNumber: "A-204",
    relationship: "Father",
    checkInTime: new Date("2024-03-17T11:00:00"),
    status: "checked-in",
    loggedByName: "Security",
  },
];

// Mock health reports
export const mockHealthReports: HealthReport[] = [
  {
    id: 'health-1',
    userId: 'user-1',
    userName: 'Lahari Kalluru',
    roomNumber: 'A-204',
    issueType: 'illness',
    symptoms: 'Fever, headache, body pain',
    description: 'Having high fever since morning, need medical attention.',
    needsAmbulance: false,
    createdAt: new Date('2024-03-15T08:00:00'),
    status: 'resolved',
    notes: 'Visited hostel doctor. Prescribed medication for viral fever.',
  },
];

// Mock feedback
export const mockFeedback: Feedback[] = [
  {
    id: 'feed-1',
    userId: 'user-1',
    category: 'food',
    rating: 4,
    comment: 'The food quality has improved significantly this month. Good variety of dishes.',
    isAnonymous: false,
    createdAt: new Date('2024-03-16T19:00:00'),
  },
  {
    id: 'feed-2',
    userId: 'user-2',
    category: 'cleaning',
    rating: 3,
    comment: 'Room cleaning is good but common areas need more attention.',
    isAnonymous: true,
    createdAt: new Date('2024-03-15T10:00:00'),
  },
];

// Mock emergency alerts (for warden dashboard)
export const mockEmergencyAlerts: EmergencyAlert[] = [];

// Dashboard stats
export const mockDashboardStats: DashboardStats = {
  totalComplaints: 45,
  pendingComplaints: 12,
  resolvedComplaints: 28,
  pendingOutpasses: 8,
  activeAlerts: 0,
  totalStudents: 450,
  activeVisitors: 3,
};

// Category icons and labels
export const complaintCategories = [
  { value: 'water', label: 'Water Supply', icon: 'Droplets' },
  { value: 'food', label: 'Food Quality', icon: 'UtensilsCrossed' },
  { value: 'cleaning', label: 'Cleaning', icon: 'Sparkles' },
  { value: 'laundry', label: 'Laundry', icon: 'Shirt' },
  { value: 'electricity', label: 'Electricity', icon: 'Zap' },
  { value: 'maintenance', label: 'Maintenance', icon: 'Wrench' },
  { value: 'security', label: 'Security', icon: 'Shield' },
  { value: 'other', label: 'Other', icon: 'MoreHorizontal' },
] as const;
