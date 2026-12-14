import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { isFirebaseConfigured, storage } from './firebase/config';

const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

export const isCloudinaryConfigured = Boolean(
  CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET
);

export async function compressImage(
  file: File,
  maxDim = 1200,
  quality = 0.78
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Image compression failed'));
              return;
            }
            resolve({ blob, dataUrl });
          },
          'image/jpeg',
          quality
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadDiaryPhoto(
  schoolId: string,
  logId: string,
  file: File,
  index: number
): Promise<string> {
  // 1. Prefer Cloudinary (free 25GB, no credit card required)
  if (isCloudinaryConfigured && CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET) {
    const { blob } = await compressImage(file, 1200, 0.78);
    const formData = new FormData();
    formData.append('file', blob, `photo_${index}.jpg`);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('folder', `srcpreschool/${schoolId}/dailyLogs/${logId}`);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: formData }
    );
    if (!res.ok) {
      throw new Error('Cloudinary upload failed. Check cloud name and unsigned preset.');
    }
    const data = (await res.json()) as { secure_url?: string };
    if (!data.secure_url) {
      throw new Error('Cloudinary did not return a secure URL.');
    }
    return data.secure_url;
  }

  // 2. Fallback to compressed thumbnail dataUrl (Spark-safe, works without Blaze)
  const { dataUrl } = await compressImage(file, 640, 0.7);
  if (isFirebaseConfigured && storage && process.env.NEXT_PUBLIC_USE_FIREBASE_STORAGE === 'true') {
    const { blob } = await compressImage(file, 1200, 0.78);
    const storageRef = ref(
      storage,
      `schools/${schoolId}/dailyLogs/${logId}/${index}_${Date.now()}.jpg`
    );
    await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
    return getDownloadURL(storageRef);
  }
  return dataUrl;
}

export async function uploadSchoolImage(
  schoolId: string,
  file: File,
  folder = 'uploads'
): Promise<string> {
  return uploadDiaryPhoto(schoolId, folder, file, Date.now());
}
