import { collection, doc, setDoc, deleteDoc, getDocs, query, orderBy, Timestamp, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { PlannerEvent } from '../types';

export async function createEvent(userId: string, eventData: Omit<PlannerEvent, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<PlannerEvent> {
 const eventsRef = collection(db, 'users', userId, 'events');
 const eventDoc = doc(eventsRef); // Auto-generate ID

 const newEvent: PlannerEvent = {
 ...eventData,
 id: eventDoc.id,
 userId,
 createdAt: Timestamp.now(),
 updatedAt: Timestamp.now()
 };

 await setDoc(eventDoc, newEvent);
 return newEvent;
}

export async function updateEvent(userId: string, eventId: string, updates: Partial<PlannerEvent>): Promise<void> {
 const eventRef = doc(db, 'users', userId, 'events', eventId);
 await updateDoc(eventRef, {
 ...updates,
 updatedAt: Timestamp.now()
 });
}

export async function deleteEvent(userId: string, eventId: string): Promise<void> {
 const eventRef = doc(db, 'users', userId, 'events', eventId);
 await deleteDoc(eventRef);
}

export async function getUserEvents(userId: string): Promise<PlannerEvent[]> {
 const eventsRef = collection(db, 'users', userId, 'events');
 const q = query(eventsRef, orderBy('date', 'asc'), orderBy('startTime', 'asc'));
 const snapshot = await getDocs(q);
 
 return snapshot.docs.map(doc => doc.data() as PlannerEvent);
}
