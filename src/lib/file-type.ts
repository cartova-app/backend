import { HttpUnprocessableEntity } from '@httpx/exception';
import { fileTypeFromBuffer } from 'file-type';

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
