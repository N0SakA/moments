import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage, auth } from '../lib/firebase';
import { Attachment } from '../types';

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
const ALLOWED_MIME_TYPES = [
 'image/jpeg',
 'image/png',
 'image/webp',
 'application/pdf'
];

export async function uploadAttachment(
 file: File,
 userId: string,
 entryId: string
): Promise<Attachment> {
 const currentUserUid = auth.currentUser?.uid;
 if (!currentUserUid) throw new Error("User must be authenticated to upload files.");
 if (currentUserUid !== userId) throw new Error("Unauthorized: user ID mismatch.");
 
 if (!entryId) throw new Error("Missing entry ID");
 
 if (!ALLOWED_MIME_TYPES.includes(file.type)) {
 throw new Error("Unsupported file type. Only JPG, PNG, WEBP, and PDF are allowed.");
 }
 
 if (file.size > MAX_FILE_SIZE) {
 throw new Error("File size exceeds 25MB limit.");
 }

 const attachmentId = crypto.randomUUID();
 const storagePath = `users/${currentUserUid}/entries/${entryId}/attachments/${attachmentId}`;
 
 const storageRef = ref(storage, storagePath);
 
 await uploadBytes(storageRef, file, {
 contentType: file.type,
 customMetadata: {
 userId,
 entryId
 }
 });

 const downloadUrl = await getDownloadURL(storageRef);

 return {
 id: attachmentId,
 fileName: file.name,
 contentType: file.type,
 size: file.size,
 storagePath,
 downloadUrl,
 createdAt: Date.now()
 };
}

export async function deleteAttachmentFile(storagePath: string): Promise<void> {
 const currentUserUid = auth.currentUser?.uid;
 if (!currentUserUid) throw new Error("User must be authenticated to delete files.");

 // Extra safeguard: Ensure the path belongs to the current user
 if (!storagePath.startsWith(`users/${currentUserUid}/`)) {
 throw new Error("Unauthorized: Cannot delete files outside your own directory.");
 }

 try {
 const storageRef = ref(storage, storagePath);
 await deleteObject(storageRef);
 } catch (error) {
 console.error("Failed to delete attachment from storage", error);
 throw error;
 }
}
