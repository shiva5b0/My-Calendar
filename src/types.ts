import { Timestamp } from "firebase/firestore";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  createdAt: Timestamp;
  settings: {
    theme: "light" | "dark" | "system";
    notificationsEnabled: boolean;
    workStartTime: string; // "09:00"
    workEndTime: string;   // "17:00"
  };
}

export type EventCategory = "meeting" | "task" | "focus" | "personal" | "birthday";

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: Timestamp;
  end: Timestamp;
  category: EventCategory;
  color?: string;
  isAllDay: boolean;
  priority: "low" | "medium" | "high";
  location?: string;
  meetingLink?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Birthday {
  id: string;
  name: string;
  date: Timestamp; // Year can be dummy if unknown (e.g. 1900)
  reminders: {
    daily: boolean;
    weekly: boolean;
    monthly: boolean;
    yearly: boolean;
  };
  notes?: string;
  createdAt: Timestamp;
}

export interface Reminder {
  id: string;
  title: string;
  timestamp: Timestamp;
  completed: boolean;
  repeat: "none" | "daily" | "weekly" | "monthly" | "yearly";
  category: string;
  createdAt: Timestamp;
}
