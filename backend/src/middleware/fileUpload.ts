import { NextFunction, Request, Response } from 'express';
import multer from 'multer';

function singleMemoryFile(fieldName: string, fileSize: number) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize, files: 1, fields: 0, parts: 1 },
  }).single(fieldName);

  return (req: Request, res: Response, next: NextFunction): void => {
    upload(req, res, (error: unknown) => {
      if (!error) {
        next();
        return;
      }

      if (error instanceof multer.MulterError) {
        const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        res.status(status).json({
          success: false,
          message:
            error.code === 'LIMIT_FILE_SIZE'
              ? 'Uploaded file exceeds the allowed size.'
              : 'Invalid upload form. Include exactly one file in the expected field.',
        });
        return;
      }

      next(error);
    });
  };
}

export const receiveProductImage = singleMemoryFile('image', 5 * 1024 * 1024);
export const receiveProductCsv = singleMemoryFile('file', 1 * 1024 * 1024);
