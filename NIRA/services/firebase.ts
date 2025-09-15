import {
  collection,
  addDoc,
  updateDoc,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  GeoPoint,
  increment
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/firebaseConfig';

// Data Types
export interface Issue {
  id?: string;
  title: string;
  description: string;
  category: IssueCategory;
  priority: Priority;
  status: IssueStatus;
  location: {
    address: string;
    coordinates: GeoPoint;
    ward: string;
    pincode: string;
  };
  reportedBy: string; // user ID
  reportedAt: Timestamp;
  photos: string[]; // URLs
  assignedTo?: string; // officer ID
  assignedAt?: Timestamp;
  department: Department;
  slaDeadline: Timestamp;
  escalationLevel: number;
  verifications: Verification[];
  completedAt?: Timestamp;
  tags: string[];
  upvotes: number;
  views: number;
}

export interface User {
  id?: string;
  email: string;
  name: string;
  phone: string;
  ward: string;
  civicScore: number;
  issuesReported: number;
  issuesVerified: number;
  badges: Badge[];
  joinedAt: Timestamp;
  lastActive: Timestamp;
  isVerified: boolean;
  role: UserRole;
}

export interface Ward {
  id?: string;
  name: string;
  number: string;
  boundaries: GeoPoint[];
  population: number;
  mla: string;
  corporator: string;
  departments: Department[];
  activeIssues: number;
  resolvedIssues: number;
  averageResolutionTime: number; // in hours
}

export interface Officer {
  id?: string;
  name: string;
  designation: string;
  department: Department;
  contact: {
    phone: string;
    email: string;
  };
  wards: string[]; // ward IDs
  activeIssues: number;
  resolvedIssues: number;
  averageResponseTime: number; // in hours
  rating: number;
  isActive: boolean;
}

export interface Verification {
  userId: string;
  timestamp: Timestamp;
  type: 'reported' | 'in_progress' | 'completed' | 'rejected';
  photos?: string[];
  comments?: string;
  score: number; // +1 for valid, -1 for invalid, 0 for neutral
}

export interface Escalation {
  issueId: string;
  level: number;
  triggeredAt: Timestamp;
  triggeredBy: 'auto' | 'manual';
  notifiedOfficers: string[];
  template: string;
  status: 'sent' | 'acknowledged' | 'resolved';
}

export interface CivicScore {
  userId: string;
  totalScore: number;
  breakdown: {
    issuesReported: number;
    issuesVerified: number;
    accuracyBonus: number;
    timelyReporting: number;
    communityEngagement: number;
  };
  level: string;
  badges: Badge[];
}

export enum IssueCategory {
  POTHOLE = 'pothole',
  GARBAGE = 'garbage',
  STREETLIGHT = 'streetlight',
  WATER_SUPPLY = 'water_supply',
  DRAINAGE = 'drainage',
  TRAFFIC = 'traffic',
  NOISE_POLLUTION = 'noise_pollution',
  ILLEGAL_CONSTRUCTION = 'illegal_construction',
  OTHER = 'other'
}

export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

export enum IssueStatus {
  REPORTED = 'reported',
  VERIFIED = 'verified',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
  ESCALATED = 'escalated'
}

export enum Department {
  PWD = 'Public Works Department',
  HEALTH = 'Health Department',
  ELECTRICAL = 'Electrical Department',
  WATER = 'Water Department',
  TRAFFIC = 'Traffic Police',
  ENVIRONMENT = 'Environment Department',
  FIRE = 'Fire Department'
}

export enum UserRole {
  CITIZEN = 'citizen',
  OFFICER = 'officer',
  ADMIN = 'admin',
  VERIFIER = 'verifier'
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: Timestamp;
}

// Collection names
export const COLLECTIONS = {
  ISSUES: 'issues',
  USERS: 'users',
  WARDS: 'wards',
  OFFICERS: 'officers',
  VERIFICATIONS: 'verifications',
  ESCALATIONS: 'escalations',
  CIVIC_SCORES: 'civic_scores',
  ANALYTICS: 'analytics'
};

// SLA Rules (in hours)
export const SLA_RULES: Record<IssueCategory, number> = {
  [IssueCategory.POTHOLE]: 168, // 7 days
  [IssueCategory.GARBAGE]: 24, // 1 day
  [IssueCategory.STREETLIGHT]: 72, // 3 days
  [IssueCategory.WATER_SUPPLY]: 48, // 2 days
  [IssueCategory.DRAINAGE]: 120, // 5 days
  [IssueCategory.TRAFFIC]: 72, // 3 days
  [IssueCategory.NOISE_POLLUTION]: 48, // 2 days
  [IssueCategory.ILLEGAL_CONSTRUCTION]: 240, // 10 days
  [IssueCategory.OTHER]: 120 // 5 days
};

// Firebase Service Functions

export class FirebaseService {
  // Issue Management
  static async reportIssue(issue: Omit<Issue, 'id' | 'reportedAt' | 'slaDeadline' | 'escalationLevel' | 'verifications' | 'upvotes' | 'views'>): Promise<string> {
    const slaHours = SLA_RULES[issue.category];
    const slaDeadline = new Date();
    slaDeadline.setHours(slaDeadline.getHours() + slaHours);

    const newIssue: Omit<Issue, 'id'> = {
      ...issue,
      reportedAt: Timestamp.now(),
      slaDeadline: Timestamp.fromDate(slaDeadline),
      escalationLevel: 0,
      verifications: [],
      upvotes: 0,
      views: 0
    };

    const docRef = await addDoc(collection(db, COLLECTIONS.ISSUES), newIssue);

    // Update user stats
    await this.updateUserStats(issue.reportedBy, 'issuesReported');

    return docRef.id;
  }

  static async uploadPhoto(file: Blob, path: string): Promise<string> {
    const storageRef = ref(storage, `issues/${path}/${Date.now()}`);
    const snapshot = await uploadBytes(storageRef, file);
    return await getDownloadURL(snapshot.ref);
  }

  static async getIssuesByWard(wardId: string, status?: IssueStatus): Promise<Issue[]> {
    let q = query(
      collection(db, COLLECTIONS.ISSUES),
      where('location.ward', '==', wardId),
      orderBy('reportedAt', 'desc')
    );

    if (status) {
      q = query(q, where('status', '==', status));
    }

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Issue));
  }

  static async getIssuesByUser(userId: string): Promise<Issue[]> {
    const q = query(
      collection(db, COLLECTIONS.ISSUES),
      where('reportedBy', '==', userId),
      orderBy('reportedAt', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Issue));
  }

  static async updateIssueStatus(issueId: string, status: IssueStatus, officerId?: string): Promise<void> {
    const updateData: any = { status };

    if (status === IssueStatus.ASSIGNED && officerId) {
      updateData.assignedTo = officerId;
      updateData.assignedAt = Timestamp.now();
    }

    if (status === IssueStatus.COMPLETED) {
      updateData.completedAt = Timestamp.now();
    }

    await updateDoc(doc(db, COLLECTIONS.ISSUES, issueId), updateData);
  }

  // User Management
  static async createUser(user: Omit<User, 'id' | 'civicScore' | 'issuesReported' | 'issuesVerified' | 'badges' | 'joinedAt' | 'lastActive'>): Promise<string> {
    const newUser: Omit<User, 'id'> = {
      ...user,
      civicScore: 0,
      issuesReported: 0,
      issuesVerified: 0,
      badges: [],
      joinedAt: Timestamp.now(),
      lastActive: Timestamp.now()
    };

    const docRef = await addDoc(collection(db, COLLECTIONS.USERS), newUser);
    return docRef.id;
  }

  static async updateUserStats(userId: string, field: 'issuesReported' | 'issuesVerified'): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.USERS, userId), {
      [field]: increment(1),
      civicScore: increment(field === 'issuesReported' ? 10 : 5),
      lastActive: Timestamp.now()
    });
  }

  static async getUserByEmail(email: string): Promise<User | null> {
    const q = query(collection(db, COLLECTIONS.USERS), where('email', '==', email), limit(1));
    const snapshot = await getDocs(q);

    if (snapshot.empty) return null;

    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() } as User;
  }

  // Verification System
  static async addVerification(issueId: string, verification: Omit<Verification, 'timestamp'>): Promise<void> {
    const newVerification: Verification = {
      ...verification,
      timestamp: Timestamp.now()
    };

    // Add verification to issue
    const issueRef = doc(db, COLLECTIONS.ISSUES, issueId);
    await updateDoc(issueRef, {
      verifications: [...verification as any, newVerification]
    });

    // Update user stats
    await this.updateUserStats(verification.userId, 'issuesVerified');
  }

  // Ward Management
  static async getWardStats(wardId: string): Promise<any> {
    const q = query(collection(db, COLLECTIONS.ISSUES), where('location.ward', '==', wardId));
    const snapshot = await getDocs(q);

    const issues = snapshot.docs.map(doc => doc.data() as Issue);
    const activeIssues = issues.filter(issue =>
      ![IssueStatus.COMPLETED, IssueStatus.REJECTED].includes(issue.status)
    ).length;

    const resolvedIssues = issues.filter(issue =>
      issue.status === IssueStatus.COMPLETED
    ).length;

    return {
      totalIssues: issues.length,
      activeIssues,
      resolvedIssues,
      categories: this.groupByCategory(issues),
      departments: this.groupByDepartment(issues)
    };
  }

  // Escalation System
  static async createEscalation(escalation: Omit<Escalation, 'triggeredAt'>): Promise<string> {
    const newEscalation: Omit<Escalation, 'id'> = {
      ...escalation,
      triggeredAt: Timestamp.now()
    };

    const docRef = await addDoc(collection(db, COLLECTIONS.ESCALATIONS), newEscalation);
    return docRef.id;
  }

  // Analytics
  static async getDashboardStats(): Promise<any> {
    const issuesSnapshot = await getDocs(collection(db, COLLECTIONS.ISSUES));
    const issues = issuesSnapshot.docs.map(doc => doc.data() as Issue);

    return {
      totalIssues: issues.length,
      activeIssues: issues.filter(issue =>
        ![IssueStatus.COMPLETED, IssueStatus.REJECTED].includes(issue.status)
      ).length,
      resolvedIssues: issues.filter(issue =>
        issue.status === IssueStatus.COMPLETED
      ).length,
      averageResolutionTime: this.calculateAverageResolutionTime(issues),
      categoryBreakdown: this.groupByCategory(issues),
      statusBreakdown: this.groupByStatus(issues)
    };
  }

  // Helper Methods
  private static groupByCategory(issues: Issue[]): Record<string, number> {
    return issues.reduce((acc, issue) => {
      acc[issue.category] = (acc[issue.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  private static groupByDepartment(issues: Issue[]): Record<string, number> {
    return issues.reduce((acc, issue) => {
      acc[issue.department] = (acc[issue.department] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  private static groupByStatus(issues: Issue[]): Record<string, number> {
    return issues.reduce((acc, issue) => {
      acc[issue.status] = (acc[issue.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  private static calculateAverageResolutionTime(issues: Issue[]): number {
    const completedIssues = issues.filter(issue =>
      issue.status === IssueStatus.COMPLETED && issue.completedAt
    );

    if (completedIssues.length === 0) return 0;

    const totalTime = completedIssues.reduce((acc, issue) => {
      const reportedTime = issue.reportedAt.toMillis();
      const completedTime = issue.completedAt!.toMillis();
      return acc + (completedTime - reportedTime);
    }, 0);

    return totalTime / completedIssues.length / (1000 * 60 * 60); // Convert to hours
  }

  // Escalation Templates
  static generateEscalationTemplate(issue: Issue, daysPending: number): string {
    return `
Respected Sir/Madam,

Reference: Public Issue #${issue.id}
Category: ${issue.category}
First Reported: ${issue.reportedAt.toDate().toLocaleDateString()}
Location: ${issue.location.address}

As per departmental SLA guidelines, the standard resolution timeline
for ${issue.category} issues is ${SLA_RULES[issue.category] / 24} days.
This issue has been pending for ${daysPending} days.

Request your kind intervention to expedite resolution.

Issue Details:
- Priority: ${issue.priority}
- Department: ${issue.department}
- Current Status: ${issue.status}

Regards,
${issue.upvotes} concerned citizens

Track this issue: [App Link]
    `.trim();
  }
}