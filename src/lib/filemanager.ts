import fs from 'node:fs/promises';
import path from 'node:path';
import { HttpUnprocessableEntity } from '@httpx/exception';
import { fileTypeFromBuffer } from 'file-type';

export const saveImageToStorage = async (file: File) => {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const fileName = `${Date.now()}-${file.name}`;
  const uploadPath = path.join('images', fileName);
  await fs.writeFile(uploadPath, buffer);

  return fileName;
};

export const validateImage = async (file: File) => {
  if (file.size > 10 * 1024 * 1024) throw new HttpUnprocessableEntity({ message: 'Image size exceeds 10MB' });
  const image = await fileTypeFromBuffer(await file.arrayBuffer());

  if (
    !(
      image?.mime === 'image/png' ||
      image?.mime === 'image/jpeg' ||
      image?.mime === 'image/jpg' ||
      image?.mime === 'image/webp'
    )
  ) {
    throw new HttpUnprocessableEntity({ message: 'Invalid image format' });
  }
};
