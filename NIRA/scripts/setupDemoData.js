// Demo Data Setup Script for NIRA
// Run this after setting up Firebase credentials

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc } from 'firebase/firestore';

// Replace with your Firebase config
const firebaseConfig = {
  // Your config here
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const demoData = {
  wards: {
    'ward-001': {
      name: "Rajajinagar",
      number: "001",
      population: 45000,
      mla: "Suresh Kumar",
      corporator: "Priya Sharma",
      activeIssues: 23,
      resolvedIssues: 156,
      averageResolutionTime: 4.2
    },
    'ward-002': {
      name: "Malleswaram",
      number: "002",
      population: 38000,
      mla: "Rajesh Gowda",
      corporator: "Anil Kumar",
      activeIssues: 18,
      resolvedIssues: 203,
      averageResolutionTime: 3.8
    }
  },

  users: {
    'demo-user-1': {
      email: "priya.citizen@gmail.com",
      name: "Priya Sharma",
      phone: "+919876543210",
      ward: "ward-001",
      civicScore: 245,
      issuesReported: 12,
      issuesVerified: 8,
      badges: [],
      joinedAt: new Date('2024-01-15T10:30:00.000Z'),
      lastActive: new Date('2024-02-15T14:20:00.000Z'),
      isVerified: true,
      role: "citizen"
    },
    'demo-user-2': {
      email: "rajesh.volunteer@gmail.com",
      name: "Rajesh Kumar",
      phone: "+919765432109",
      ward: "ward-002",
      civicScore: 580,
      issuesReported: 28,
      issuesVerified: 45,
      badges: [],
      joinedAt: new Date('2023-11-20T09:15:00.000Z'),
      lastActive: new Date('2024-02-15T16:45:00.000Z'),
      isVerified: true,
      role: "citizen"
    }
  },

  officers: {
    'officer-pwd-001': {
      name: "Suresh Babu",
      designation: "Assistant Engineer",
      department: "Public Works Department",
      contact: {
        phone: "+919543216780",
        email: "suresh.pwd@bengaluru.gov.in"
      },
      wards: ["ward-001", "ward-002"],
      activeIssues: 15,
      resolvedIssues: 89,
      averageResponseTime: 2.4,
      rating: 4.2,
      isActive: true
    },
    'officer-health-001': {
      name: "Dr. Lakshmi Devi",
      designation: "Health Inspector",
      department: "Health Department",
      contact: {
        phone: "+919432165780",
        email: "lakshmi.health@bengaluru.gov.in"
      },
      wards: ["ward-001"],
      activeIssues: 8,
      resolvedIssues: 156,
      averageResponseTime: 1.2,
      rating: 4.7,
      isActive: true
    }
  },

  issues: {
    'issue-001': {
      title: "Large pothole causing traffic jam",
      description: "Deep pothole on Rajajinagar main road near bus stop causing severe traffic issues and vehicle damage",
      category: "pothole",
      priority: "high",
      status: "in_progress",
      location: {
        address: "Rajajinagar Main Road, Near Bus Stop, Bangalore",
        ward: "ward-001",
        pincode: "560010"
      },
      reportedBy: "demo-user-1",
      reportedAt: new Date('2024-02-10T09:30:00.000Z'),
      photos: [
        "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400",
        "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400"
      ],
      assignedTo: "officer-pwd-001",
      assignedAt: new Date('2024-02-11T14:20:00.000Z'),
      department: "Public Works Department",
      slaDeadline: new Date('2024-02-17T09:30:00.000Z'),
      escalationLevel: 1,
      verifications: [
        {
          userId: "demo-user-2",
          timestamp: new Date('2024-02-10T15:45:00.000Z'),
          type: "reported",
          score: 1,
          comments: "Confirmed, very dangerous pothole"
        }
      ],
      tags: ["pothole", "ward-001", "560010", "high"],
      upvotes: 23,
      views: 156
    },
    'issue-002': {
      title: "Garbage not collected for 3 days",
      description: "Garbage accumulating near apartment complex causing hygiene issues and bad smell",
      category: "garbage",
      priority: "medium",
      status: "completed",
      location: {
        address: "Green Valley Apartments, Malleswaram, Bangalore",
        ward: "ward-002",
        pincode: "560003"
      },
      reportedBy: "demo-user-2",
      reportedAt: new Date('2024-02-12T07:15:00.000Z'),
      photos: [
        "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=400"
      ],
      assignedTo: "officer-health-001",
      assignedAt: new Date('2024-02-12T10:30:00.000Z'),
      department: "Health Department",
      slaDeadline: new Date('2024-02-13T07:15:00.000Z'),
      escalationLevel: 0,
      completedAt: new Date('2024-02-13T06:45:00.000Z'),
      verifications: [
        {
          userId: "demo-user-1",
          timestamp: new Date('2024-02-12T11:20:00.000Z'),
          type: "reported",
          score: 1,
          comments: "Yes, garbage overflowing"
        },
        {
          userId: "demo-user-1",
          timestamp: new Date('2024-02-13T07:30:00.000Z'),
          type: "completed",
          score: 1,
          comments: "Cleaned properly, issue resolved"
        }
      ],
      tags: ["garbage", "ward-002", "560003"],
      upvotes: 12,
      views: 89
    }
  }
};

async function setupDemoData() {
  try {
    console.log('Setting up demo data...');

    // Setup wards
    for (const [id, data] of Object.entries(demoData.wards)) {
      await setDoc(doc(db, 'wards', id), data);
      console.log(`Ward ${id} created`);
    }

    // Setup users
    for (const [id, data] of Object.entries(demoData.users)) {
      await setDoc(doc(db, 'users', id), data);
      console.log(`User ${id} created`);
    }

    // Setup officers
    for (const [id, data] of Object.entries(demoData.officers)) {
      await setDoc(doc(db, 'officers', id), data);
      console.log(`Officer ${id} created`);
    }

    // Setup issues
    for (const [id, data] of Object.entries(demoData.issues)) {
      await setDoc(doc(db, 'issues', id), data);
      console.log(`Issue ${id} created`);
    }

    console.log('Demo data setup complete!');
  } catch (error) {
    console.error('Error setting up demo data:', error);
  }
}

// Run the setup
setupDemoData();