import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Entry } from '../types';

export interface PastSelfSource {
 entryId: string;
 title: string;
 date: string;
 excerpt: string;
}

export interface PastSelfResponse {
 answer: string;
 confidence: 'high' | 'medium' | 'low';
 sources: PastSelfSource[];
}

export type MemoryLensMode = 'what_changed' | 'recurring_themes' | 'then_vs_now' | 'unresolved_threads';

export interface MemoryLensInsight {
 label: string;
 text: string;
}

export interface MemoryLensTheme {
 name: string;
 description: string;
 entryCount: number;
}

export interface MemoryLensResponse {
 title: string;
 summary: string;
 insights?: MemoryLensInsight[];
 themes?: MemoryLensTheme[];
 confidence: 'high' | 'medium' | 'low';
 sourceEntryIds?: string[];
 sources?: PastSelfSource[]; // We will populate this locally based on sourceEntryIds
}

export class IntelligenceService {
 /**
 * Stop words to ignore during basic TF-like keyword extraction
 */
 private readonly STOP_WORDS = new Set([
 'what', 'when', 'where', 'who', 'why', 'how', 'is', 'are', 'was', 'were',
 'am', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
 'shall', 'will', 'should', 'would', 'may', 'might', 'must', 'can', 'could',
 'a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'from',
 'by', 'about', 'as', 'into', 'like', 'through', 'after', 'over', 'between',
 'out', 'against', 'during', 'without', 'before', 'under', 'around', 'among',
 'of', 'in', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'my', 'your', 'his',
 'her', 'its', 'our', 'their', 'mine', 'yours', 'hers', 'ours', 'theirs',
 'me', 'him', 'us', 'them', 'this', 'that', 'these', 'those', 'then', 'than',
 'so', 'if', 'because', 'until', 'while', 'since', 'though', 'although'
 ]);

 /**
 * Simple tokenizer and keyword extractor
 */
 private extractKeywords(text: string): string[] {
 const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
 return words.filter(w => w.length > 2 && !this.STOP_WORDS.has(w));
 }

 /**
 * Lightweight local relevance scoring
 */
 private scoreEntry(entry: Entry, keywords: string[]): number {
 let score = 0;
 
 if (keywords.length === 0) return 1; // if no keywords, just return base score to rely on recency

 const titleLower = entry.title.toLowerCase();
 const contentLower = (entry.content || '').toLowerCase();
 const categoryLower = (entry.category || '').toLowerCase();
 
 for (const kw of keywords) {
 // Title match is weighted higher
 if (titleLower.includes(kw)) score += 3;
 if (categoryLower.includes(kw)) score += 2;
 
 // Count occurrences in content
 const regex = new RegExp(`\\b${kw}\\b`, 'g');
 const matches = contentLower.match(regex);
 if (matches) {
 score += matches.length;
 }
 }

 return score;
 }

 /**
 * Main feature entrypoint
 */
 async askMyPastSelf(userId: string, question: string, idToken: string): Promise<PastSelfResponse> {
 // 1. Fetch a bounded set of recent entries for the user
 // We only fetch active entries, excluding trash
 const entriesRef = collection(db, 'users', userId, 'entries');
 const q = query(
 entriesRef,
 where('status', '==', 'active'),
 orderBy('createdAt', 'desc'),
 limit(50) // bounded retrieval
 );
 
 const snapshot = await getDocs(q);
 const recentEntries = snapshot.docs.map(doc => {
 const data = doc.data();
 return {
 id: doc.id,
 ...data,
 } as Entry;
 });

 if (recentEntries.length === 0) {
 return {
 answer: "I couldn't find any journal entries to answer this question.",
 confidence: 'low',
 sources: []
 };
 }

 // 2. Score entries based on question keywords
 const keywords = this.extractKeywords(question);
 
 const scoredEntries = recentEntries.map(entry => ({
 entry,
 score: this.scoreEntry(entry, keywords)
 }));

 // 3. Sort by score (descending) and then by date (descending)
 scoredEntries.sort((a, b) => {
 if (b.score !== a.score) {
 return b.score - a.score;
 }
 return b.entry.createdAt.toMillis() - a.entry.createdAt.toMillis();
 });

 // 4. Select top 8 entries to serve as context
 // Even if score is 0, we'll send some recent ones if requested
 const topEntries = scoredEntries.slice(0, 8).map(se => se.entry);
 
 const contextEntries = topEntries.map(e => ({
 id: e.id,
 title: e.title,
 date: e.createdAt.toDate().toLocaleDateString(undefined, { 
 year: 'numeric', month: 'short', day: 'numeric', 
 hour: '2-digit', minute: '2-digit' 
 }),
 content: e.content || ''
 }));

 // 5. Send to secure backend
 const response = await fetch('/api/gemini/ask-past-self', {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${idToken}`
 },
 body: JSON.stringify({
 question,
 contextEntries
 })
 });

 if (!response.ok) {
 const errorData = await response.json().catch(() => ({}));
 throw new Error(errorData.error || 'Failed to process intelligence request');
 }

 const result = await response.json() as PastSelfResponse;
 
 // 6. Hardening: Validate and sanitize sources from Gemini
 // We completely overwrite Gemini's title, date, and excerpt generation
 // using the authoritative entries we originally pulled from Firestore.
 if (result.sources && Array.isArray(result.sources)) {
 const validSources: PastSelfSource[] = [];
 
 for (const source of result.sources) {
 // Find the authoritative entry in our bounded context array
 const authoritativeEntry = topEntries.find(e => e.id === source.entryId);
 
 if (authoritativeEntry) {
 // Generate a clean excerpt locally
 let localExcerpt = authoritativeEntry.content || '';
 if (localExcerpt.length > 150) {
 localExcerpt = localExcerpt.substring(0, 150).trim() + '...';
 }

 validSources.push({
 entryId: authoritativeEntry.id,
 title: authoritativeEntry.title || 'Untitled Entry',
 date: authoritativeEntry.createdAt.toDate().toLocaleDateString(undefined, { 
 year: 'numeric', month: 'short', day: 'numeric' 
 }),
 excerpt: localExcerpt
 });
 }
 }
 
 // Replace the model's sources with our validated, sanitized ones
 result.sources = validSources;
 }

 return result;
 }

 /**
 * Memory Lens Entrypoint
 */
 async memoryLens(userId: string, question: string, mode: MemoryLensMode, idToken: string): Promise<MemoryLensResponse> {
 // 1. Fetch bounded set of entries
 const entriesRef = collection(db, 'users', userId, 'entries');
 const q = query(
 entriesRef,
 where('status', '==', 'active'),
 orderBy('createdAt', 'desc'),
 limit(50)
 );
 
 const snapshot = await getDocs(q);
 const recentEntries = snapshot.docs.map(doc => {
 const data = doc.data();
 return {
 id: doc.id,
 ...data,
 } as Entry;
 });

 if (recentEntries.length === 0) {
 return {
 title: "No Journal Evidence",
 summary: "I couldn't find any journal entries to analyze.",
 confidence: 'low',
 sourceEntryIds: [],
 sources: []
 };
 }

 // 2. Score entries based on question keywords
 const keywords = this.extractKeywords(question);
 
 const scoredEntries = recentEntries.map(entry => ({
 entry,
 score: this.scoreEntry(entry, keywords)
 }));

 scoredEntries.sort((a, b) => {
 if (b.score !== a.score) return b.score - a.score;
 return b.entry.createdAt.toMillis() - a.entry.createdAt.toMillis();
 });

 // We take top 10 for Memory Lens to give slightly broader context for themes/changes
 const topEntries = scoredEntries.slice(0, 10).map(se => se.entry);
 
 // Sort them chronologically before sending to backend so the model can see them in order
 topEntries.sort((a, b) => a.createdAt.toMillis() - b.createdAt.toMillis());

 const contextEntries = topEntries.map(e => ({
 id: e.id,
 title: e.title,
 date: e.createdAt.toDate().toLocaleDateString(undefined, { 
 year: 'numeric', month: 'short', day: 'numeric', 
 hour: '2-digit', minute: '2-digit' 
 }),
 content: e.content || ''
 }));

 // 3. Send to backend
 const response = await fetch('/api/gemini/memory-lens', {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${idToken}`
 },
 body: JSON.stringify({
 question,
 mode,
 contextEntries
 })
 });

 if (!response.ok) {
 const errorData = await response.json().catch(() => ({}));
 throw new Error(errorData.error || 'Failed to process Memory Lens request');
 }

 const result = await response.json() as MemoryLensResponse;
 
 // 4. Source Validation and Metadata Hydration
 const validSources: PastSelfSource[] = [];
 if (result.sourceEntryIds && Array.isArray(result.sourceEntryIds)) {
 for (const entryId of result.sourceEntryIds) {
 const authoritativeEntry = topEntries.find(e => e.id === entryId);
 if (authoritativeEntry) {
 let localExcerpt = authoritativeEntry.content || '';
 if (localExcerpt.length > 150) {
 localExcerpt = localExcerpt.substring(0, 150).trim() + '...';
 }

 validSources.push({
 entryId: authoritativeEntry.id,
 title: authoritativeEntry.title || 'Untitled Entry',
 date: authoritativeEntry.createdAt.toDate().toLocaleDateString(undefined, { 
 year: 'numeric', month: 'short', day: 'numeric' 
 }),
 excerpt: localExcerpt
 });
 }
 }
 }
 result.sources = validSources;

 return result;
 }
}

export const intelligenceService = new IntelligenceService();
