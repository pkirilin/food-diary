import { type imageLib } from '@/shared/lib';

const toBlob = (dataUrl: string): Blob => {
  const [header, base64] = dataUrl.split(',');
  const type = /^data:([^;]*)/.exec(header)?.[1] ?? '';
  const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
  return new Blob([bytes], { type });
};

export const toRecognizeFormData = (images: imageLib.Image[]): FormData => {
  const formData = new FormData();

  for (const { base64, name } of images) {
    formData.append('files', toBlob(base64), name);
  }

  return formData;
};
