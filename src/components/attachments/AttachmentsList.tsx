import React, { useRef, useState } from "react";
import { Attachment } from "../../types";
import {
  Paperclip,
  X,
  FileText,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import {
  uploadAttachment,
  deleteAttachmentFile,
} from "../../services/attachment.service";

interface AttachmentsListProps {
  attachments: Attachment[];
  userId: string;
  entryId: string;
  onUpdate: (attachments: Attachment[]) => void;
}

export default function AttachmentsList({
  attachments,
  userId,
  entryId,
  onUpdate,
}: AttachmentsListProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const newAttachment = await uploadAttachment(file, userId, entryId);
      onUpdate([...attachments, newAttachment]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to upload attachment");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemove = async (attachmentToRemove: Attachment) => {
    try {
      await deleteAttachmentFile(attachmentToRemove.storagePath);
      onUpdate(attachments.filter((a) => a.id !== attachmentToRemove.id));
    } catch (err) {
      console.error("Failed to remove attachment", err);
      setError("Failed to remove attachment");
    }
  };

  return (
    <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 ">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-stone-900 dark:text-stone-100 flex items-center gap-2">
          <Paperclip className="w-4 h-4 text-stone-400 dark:text-stone-500 " />
          Attachments {attachments.length > 0 && `(${attachments.length})`}
        </h3>

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="text-xs flex items-center gap-1 font-medium text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Paperclip className="w-3 h-3" />
          )}
          Add File
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/jpeg,image/png,image/webp,application/pdf"
        />
      </div>

      {error && <p className="text-xs text-red-500 mb-4">{error}</p>}

      {attachments.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="group relative bg-stone-50 dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-3 flex items-start gap-3 hover:shadow-sm transition-shadow"
            >
              {att.contentType.startsWith("image/") ? (
                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-stone-200 dark:bg-stone-800">
                  <img
                    src={att.downloadUrl}
                    alt={att.fileName}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-lg shrink-0 bg-stone-200 dark:bg-stone-800 flex items-center justify-center text-stone-500 dark:text-stone-400 ">
                  <FileText className="w-5 h-5" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <a
                  href={att.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate block hover:underline"
                  title={att.fileName}
                >
                  {att.fileName}
                </a>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                  {(att.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>

              <button
                onClick={() => handleRemove(att)}
                className="opacity-0 group-hover:opacity-100 absolute -top-2 -right-2 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-full p-1 text-stone-400 dark:text-stone-500 hover:text-red-500 shadow-sm transition-all"
                title="Remove attachment"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
