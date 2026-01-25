import fs from 'node:fs/promises';
import path from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import { HTTPException } from 'hono/http-exception';

export const saveImageToStorage = async (file: File) => {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const fileName = `${Date.now()}-${file.name}`;
  const uploadPath = path.join('images', fileName);
  await fs.writeFile(uploadPath, buffer);

  return fileName;
};

export const validateImage = async (file: File) => {
  if (file.size > 10 * 1024 * 1024) throw new HTTPException(422, { message: 'Image size is too large' });
  const image = await fileTypeFromBuffer(await file.arrayBuffer());

  if (
    !(
      image?.mime === 'image/png' ||
      image?.mime === 'image/jpeg' ||
      image?.mime === 'image/jpg' ||
      image?.mime === 'image/webp'
    )
  ) {
    throw new HTTPException(422, { message: 'Invalid image format' });
  }
};
