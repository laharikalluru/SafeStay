// User types
export type UserRole = 'student' | 'warden' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roomNumber?: string;
  phone?: string;
  avatar?: string;
  createdAt: Date;
}

// Complaint types
export type ComplaintCategory = 
  | 'water' 
  | 'food' 
  | 'cleaning' 
  | 'laundry' 
  | 'electricity' 
  | 'maintenance'
  | 'security'
  | 'other';

export type ComplaintStatus = 'pending' | 'in-progress' | 'resolved' | 'rejected';

export type ComplaintPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Complaint {
  id: string;
  userId: string;
  userName?: string;
  roomNumber?: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  isAnonymous: boolean;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  response?: string;
}

// Announcement types
export type AnnouncementType = 'general' | 'emergency' | 'maintenance' | 'event';

export type AnnouncementPriority = 'normal' | 'important' | 'urgent';

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: AnnouncementType;
  priority?: AnnouncementPriority;
  createdBy: string;
  createdAt: Date;
  expiresAt?: Date;
  isPinned: boolean;
}

// Outpass types
export type OutpassStatus = 'pending' | 'approved' | 'rejected';

export interface Outpass {
  id: string;
  userId: string;
  userName: string;
  roomNumber: string;
  destination: string;
  purpose: string;
  departureDate: Date;
  departureTime: string;
  returnDate: Date;
  returnTime: string;
  emergencyContact: string;
  /** Parent / guardian phone (collected on application) */
  parentPhone?: string;
  status: OutpassStatus;
  createdAt: Date;
  approvedBy?: string;
  approvedAt?: Date;
  remarks?: string;
}

// Visitor types (warden gate log)
export type VisitorStatus = "checked-in" | "checked-out";

export interface Visitor {
  id: string;
  name: string;
  phone: string;
  purpose: string;
  studentName: string;
  roomNumber: string;
  relationship: string;
  checkInTime: Date;
  checkOutTime?: Date;
  status: VisitorStatus;
  loggedByName?: string;
}

// Health Report types
export type HealthIssueType = 'illness' | 'injury' | 'mental-health' | 'emergency' | 'other';

export interface HealthReport {
  id: string;
  userId: string;
  userName: string;
  roomNumber: string;
  issueType: HealthIssueType;
  symptoms: string;
  description: string;
  needsAmbulance: boolean;
  createdAt: Date;
  updatedAt?: Date;
  status: 'reported' | 'acknowledged' | 'resolved';
  notes?: string;
}

// Feedback types
export type FeedbackCategory = 'food' | 'cleaning' | 'security' | 'facilities' | 'staff' | 'other';

export interface Feedback {
  id: string;
  userId: string;
  /** Present when not anonymous; wardens use for display */
  userName?: string;
  category: FeedbackCategory;
  rating: number;
  comment: string;
  isAnonymous: boolean;
  createdAt: Date;
}

// Emergency Alert types (student SOS + warden broadcasts)
export type EmergencyType = 'sos' | 'fire' | 'medical' | 'security';

export type EmergencyAlertSource = 'student' | 'warden';

export type EmergencyAlertType = EmergencyType | 'general';

export type EmergencyAlertStatus = 'active' | 'responding' | 'resolved' | 'sent';

export interface EmergencyAlert {
  id: string;
  source: EmergencyAlertSource;
  userId?: string;
  userName?: string;
  roomNumber?: string;
  type: EmergencyAlertType;
  message?: string;
  location?: string;
  createdAt: Date;
  createdByName: string;
  status: EmergencyAlertStatus;
  respondedAt?: Date;
  respondedBy?: string;
}

// Dashboard Stats
export interface DashboardStats {
  totalComplaints: number;
  pendingComplaints: number;
  resolvedComplaints: number;
  pendingOutpasses: number;
  activeAlerts: number;
  totalStudents: number;
  activeVisitors: number;
}

// Notification types
export type NotificationType =
  | 'outpass_approved'
  | 'outpass_rejected'
  | 'complaint_update'
  | 'sos_alert'
  | 'announcement'
  | 'health_update'
  | 'emergency_broadcast';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message?: string;
  type: NotificationType;
  read: boolean;
  link?: string;
  createdAt: Date;
}

// Block types
export interface Block {
  id: string;
  name: string;
  capacity?: number;
  floors?: number;
  gender: string;
  wardenId?: string;
  wardenName?: string;
  createdAt: Date;
}

// Room types
export interface Room {
  id: string;
  blockId: string;
  blockName?: string;
  roomNumber: string;
  floor?: number;
  capacity: number;
  currentOccupancy: number;
  createdAt: Date;
}

// Room Assignment types
export interface RoomAssignment {
  id: string;
  roomId: string;
  roomNumber?: string;
  blockName?: string;
  floor?: number;
  studentId: string;
  studentName?: string;
  bedNumber?: number;
  assignedAt: Date;
  vacatedAt?: Date;
}

// Audit Log types
export interface AuditLog {
  id: string;
  actorId?: string;
  actorName?: string;
  action: string;
  tableName?: string;
  recordId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  createdAt: Date;
}

// SLA Config types
export interface SLAConfig {
  id: string;
  category: string;
  hours: number;
  updatedBy?: string;
  updatedAt: Date;
}

// Profile (admin view)
export interface Profile {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  roomNumber?: string;
  roomId?: string;
  registrationNumber?: string;
  phone?: string;
  blockId?: string;
  status?: string;
  isActive: boolean;
  createdAt: Date;
}
