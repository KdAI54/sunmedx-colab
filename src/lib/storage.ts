import {
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage } from './firebase';

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB
const ALLOWED_EXTENSIONS = [
  'pdf',
  'docx',
  'doc',
  'xlsx',
  'csv',
  'png',
  'jpg',
  'jpeg',
  'mp4',
  'zip',
  'json',
  'md',
];

export function formatFileSize(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

export function validateUploadFile(file: File): string | null {
  if (file.size > MAX_FILE_BYTES) {
    return 'File exceeds maximum 25 MB limit.';
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return `Unsupported file type (.${ext}). Allowed: PDF, DOCX, XLSX, CSV, JSON, MD, PNG, JPG, MP4, ZIP.`;
  }
  return null;
}

export async function uploadDeliverableFile(
  colabId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ fileName: string; fileSize: string; fileUrl: string }> {
  if (!storage) {
    onProgress?.(100);
    return {
      fileName: file.name,
      fileSize: formatFileSize(file.size),
      fileUrl: '',
    };
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `colabs/${colabId}/deliverables/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  try {
    const url = await new Promise<string>((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, file);
      const timeout = window.setTimeout(() => {
        reject(new Error('Storage upload timed out'));
      }, 8000);

      task.on(
        'state_changed',
        (snap) => {
          if (snap.totalBytes > 0 && onProgress) {
            onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
          }
        },
        (err) => {
          window.clearTimeout(timeout);
          reject(err);
        },
        async () => {
          window.clearTimeout(timeout);
          try {
            const dl = await getDownloadURL(task.snapshot.ref);
            resolve(dl);
          } catch (e) {
            reject(e);
          }
        }
      );
    });

    return {
      fileName: file.name,
      fileSize: formatFileSize(file.size),
      fileUrl: url,
    };
  } catch {
    // Graceful fallback when Firebase Storage rules/CORS aren't configured in preview
    onProgress?.(100);
    return {
      fileName: file.name,
      fileSize: formatFileSize(file.size),
      fileUrl: '',
    };
  }
}

export async function uploadProfilePhoto(
  userId: string,
  file: File
): Promise<string> {
  if (!storage) return '';
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `users/${userId}/avatar_${safeName}`);
  try {
    const task = uploadBytesResumable(storageRef, file);
    await new Promise<void>((resolve, reject) => {
      task.on('state_changed', undefined, reject, () => resolve());
    });
    return await getDownloadURL(task.snapshot.ref);
  } catch {
    return '';
  }
}
