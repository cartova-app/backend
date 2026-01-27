import { writeFile } from 'node:fs/promises';
import path from 'node:path';

export const saveImageToStorage = async (file: File) => {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const fileName = `${Date.now()}-${file.name}`;
  const uploadPath = path.join('images', fileName);
  await writeFile(uploadPath, buffer);

  return fileName;
};
