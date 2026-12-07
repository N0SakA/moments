import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
 displayName: string;
 nickname?: string;
 birthday?: string;
 onboarded: boolean;
}

export interface Attachment {
 id: string;
 fileName: string;
 contentType: string;
 size: number;
 storagePath: string;
 downloadUrl: string;
 createdAt: number;
}

export interface Entry {
 id: string;
 userId: string;
 title: string;
 content?: string;
 status?: 'active' | 'archived' | 'bin';
 category?: string;
 priority?: boolean;
 drawingData?: string;
 createdAt: Timestamp;
 updatedAt: Timestamp;
 messages: Message[];
 attachments?: Attachment[];
}

export interface Message {
 role: 'user' | 'model';
 parts: { text: string }[];
}

export type EventType = 'Meeting' | 'Birthday' | 'Personal' | 'Reminder' | 'Important Date' | 'Other';
export type ReminderConfig = 'No reminder' | 'At time of event' | '10 minutes before' | '30 minutes before' | '1 hour before' | '1 day before';

export interface PlannerEvent {
 id: string;
 userId: string;
 title: string;
 date: string; // YYYY-MM-DD format
 startTime?: string; // HH:mm format
 endTime?: string; // HH:mm format
 description?: string;
 eventType: EventType;
 reminderConfig: ReminderConfig;
 linkedEntryId?: string;
 createdAt: Timestamp;
 updatedAt: Timestamp;
}
