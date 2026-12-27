import { Request, Response, NextFunction } from 'express';
import { parse } from 'csv-parse/sync';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { ENV } from '../config/env';
import { createProductSchema } from '../validators/productValidator';
import { slugify } from '../utils/slugify';
import {
  isProductImageStorageAvailable,
  productImageExists,
  storeProductImage,
} from '../services/images/productImageService';

const csvHeaders = new Set([
  'name',
  'category',
  'brand',
  'sku',
  'vendorreference',
  'description',
  'shortdescription',
  'images',
  'price',
  'currency',
  'packquantity',
  'minorderquantity',
  'stockstatus',
  'specifications',
  'isfeatured',
  'status',
]);

const requiredCsvHeaders = [
  'name',
  'category',
  'brand',
  'sku',
  'description',
  'shortdescription',
  'price',
  'packquantity',
];

type CsvProductRow = Record<string, string>;

function getInsertedCount(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const insertError = error as { insertedDocs?: unknown; result?: unknown };
  if (Array.isArray(insertError.insertedDocs)) return insertError.insertedDocs.length;
  if (typeof insertError.result !== 'object' || insertError.result === null) return undefined;

  const result = insertError.result as { insertedCount?: unknown };
  return typeof result.insertedCount === 'number' &&
    Number.isSafeInteger(result.insertedCount) &&
    result.insertedCount >= 0
    ? result.insertedCount
    : undefined;
}

function parseJsonCell<T>(value: string | undefined, fallback: T, field: string): T {
  if (!value?.trim()) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(`${field} must contain valid JSON.`);
  }
}

function parseCsvBoolean(value: string | undefined, fallback: boolean, field: string): boolean {
  if (!value?.trim()) return fallback;
  if (value.trim().toLowerCase() === 'true') return true;
  if (value.trim().toLowerCase() === 'false') return false;
  throw new Error(`${field} must be true or false.`);
}

function parseCsvPrice(value: string): number {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) {
    throw new Error('price must be a non-negative INR amount with at most two decimal places.');
  }
  return Number(value);
}

export const uploadProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!isProductImageStorageAvailable(ENV.NODE_ENV)) {
      res.status(503).json({
        success: false,
        message: 'Persistent product image storage is not configured for this environment.',
      });
      return;
    }
    if (!req.file) {
      res.status(400).json({ success: false, message: 'Choose one image to upload.' });
      return;
    }

    const storedImage = await storeProductImage(req.file.buffer);
    res.status(201).json({ success: true, ...storedImage });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Unsupported image content.')) {
      res.status(415).json({ success: false, message: error.message });
      return;
    }
    next(error);
  }
};

export const importProductsCsv = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.file || !req.file.originalname.toLowerCase().endsWith('.csv')) {
      res.status(400).json({ success: false, message: 'Upload a CSV file using the file field.' });
      return;
    }

    let rows: CsvProductRow[];
    let headers: string[] = [];
    try {
      rows = parse(req.file.buffer, {
        bom: true,
        columns: (inputHeaders: string[]) => {
          headers = inputHeaders.map((header) => header.trim().toLowerCase());
          if (new Set(headers).size !== headers.length) {
            throw new Error('CSV contains duplicate column names.');
          }
          return headers;
        },
        skip_empty_lines: true,
        trim: true,
        max_record_size: 20000,
        relax_column_count: false,
      }) as CsvProductRow[];
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'CSV could not be parsed.',
      });
      return;
    }

    const actualHeaders = headers;
    const missingHeaders = requiredCsvHeaders.filter((header) => !actualHeaders.includes(header));
    const unknownHeaders = actualHeaders.filter((header) => !csvHeaders.has(header));
    if (missingHeaders.length || unknownHeaders.length) {
      res.status(400).json({
        success: false,
        message: 'CSV headers are invalid.',
        errors: [
          ...missingHeaders.map((header) => ({ field: header, message: `Missing required column: ${header}` })),
          ...unknownHeaders.map((header) => ({ field: header, message: `Unknown column: ${header}` })),
        ],
      });
      return;
    }
    if (rows.length === 0) {
      res.status(400).json({ success: false, message: 'CSV has no product rows.' });
      return;
    }
    if (rows.length > 500) {
      res.status(413).json({ success: false, message: 'CSV imports are limited to 500 products per file.' });
      return;
    }

    const categories = await Category.find({}).select('_id name slug');
    const categoryLookup = new Map<string, string | null>();
    const addCategoryAlias = (alias: string, id: string) => {
      const key = alias.trim().toLowerCase();
      const current = categoryLookup.get(key);
      categoryLookup.set(key, current && current !== id ? null : id);
    };
    for (const category of categories) {
      const id = category._id.toString();
      addCategoryAlias(id, id);
      addCategoryAlias(category.slug, id);
      addCategoryAlias(category.name, id);
    }

    const errors: Array<{ row: number; message: string }> = [];
    const prepared: Array<{
      row: number;
      product: Record<string, unknown>;
      sku: string;
      slug: string;
    }> = [];
    const seenSkus = new Set<string>();
    const seenSlugs = new Set<string>();

    rows.forEach((row, index) => {
      const rowNumber = index + 2;
      try {
        const categoryId = categoryLookup.get((row.category || '').trim().toLowerCase());
        if (!categoryId) throw new Error('category must match an existing category name, slug, or ID.');

        const images = parseJsonCell<unknown>(row.images, [], 'images');
        const specifications = parseJsonCell<unknown>(row.specifications, {}, 'specifications');
        const price = parseCsvPrice(row.price || '');
        const minOrderQuantity = row.minorderquantity?.trim()
          ? Number(row.minorderquantity)
          : 1;
        const isFeatured = parseCsvBoolean(row.isfeatured, false, 'isFeatured');
        const status = row.status?.trim() || 'draft';
        const sku = (row.sku || '').trim().toUpperCase();
        const validation = createProductSchema.safeParse({
          name: row.name,
          category: categoryId,
          brand: row.brand,
          sku,
          vendorReference: row.vendorreference || undefined,
          description: row.description,
          shortDescription: row.shortdescription,
          images,
          price,
          currency: row.currency?.trim() || 'INR',
          packQuantity: row.packquantity,
          minOrderQuantity,
          stockStatus: row.stockstatus?.trim() || 'unverified',
          specifications,
          isFeatured,
          status,
        });
        if (!validation.success) {
          const details = validation.error.issues
            .map((issue) => `${issue.path.join('.') || 'row'}: ${issue.message}`)
            .join('; ');
          throw new Error(details);
        }

        if (seenSkus.has(sku)) throw new Error(`SKU '${sku}' appears more than once in this CSV.`);
        seenSkus.add(sku);

        const baseSlug = slugify(validation.data.name).slice(0, 120) || 'product';
        const skuSlug = slugify(sku).slice(0, 80) || 'item';
        const slug = `${baseSlug}-${skuSlug}`;
        if (seenSlugs.has(slug)) {
          throw new Error(`Generated product URL '${slug}' appears more than once in this CSV.`);
        }
        seenSlugs.add(slug);
        const { price: _price, ...productData } = validation.data;
        prepared.push({
          row: rowNumber,
          sku,
          slug,
          product: {
            ...productData,
            slug,
            dataOrigin: 'vendor',
            pricePaise: Math.round(_price * 100),
            priceAvailable: true,
          },
        });
      } catch (error) {
        errors.push({
          row: rowNumber,
          message: error instanceof Error ? error.message : 'Product row is invalid.',
        });
      }
    });

    for (const entry of prepared) {
      const images = Array.isArray(entry.product.images) ? entry.product.images : [];
      for (const image of images) {
        if (
          typeof image === 'string' &&
          image.startsWith('/uploads/products/') &&
          !(await productImageExists(image))
        ) {
          errors.push({
            row: entry.row,
            message: 'A local product image reference does not exist. Upload the image before importing the CSV.',
          });
        }
      }
    }

    if (errors.length > 0) {
      res.status(400).json({ success: false, message: 'No products were imported; correct the listed rows.', errors });
      return;
    }

    const existingProducts = await Product.find({
      $or: [
        { sku: { $in: prepared.map((entry) => entry.sku) } },
        { slug: { $in: prepared.map((entry) => entry.slug) } },
      ],
    }).select('sku slug');
    const existingSkus = new Set(existingProducts.map((product) => product.sku.toUpperCase()));
    const existingSlugs = new Set(existingProducts.map((product) => product.slug));
    for (const entry of prepared) {
      if (existingSkus.has(entry.sku) || existingSlugs.has(entry.slug)) {
        errors.push({ row: entry.row, message: 'SKU or generated product URL already exists; existing records are never overwritten.' });
      }
    }
    if (errors.length > 0) {
      res.status(409).json({ success: false, message: 'No products were imported; resolve the listed conflicts.', errors });
      return;
    }

    if (req.query.dryRun === 'true') {
      res.status(200).json({
        success: true,
        preview: {
          rowCount: prepared.length,
          products: prepared.map(({ row, product, sku }) => ({
            row,
            name: product.name,
            sku,
            status: product.status,
          })),
        },
      });
      return;
    }

    if (req.query.confirm !== 'true') {
      res.status(400).json({
        success: false,
        message: 'Review the dry-run preview, then confirm the import explicitly.',
      });
      return;
    }

    try {
      const imported = await Product.insertMany(
        prepared.map((entry) => entry.product),
        { ordered: true }
      );
      res.status(201).json({
        success: true,
        importedCount: imported.length,
        products: imported.map((product) => ({
          _id: product._id,
          name: product.name,
          sku: product.sku,
          dataOrigin: product.dataOrigin,
          status: product.status,
        })),
      });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
        const insertedCount = getInsertedCount(error);
        res.status(409).json({
          success: false,
          message: 'A conflicting SKU or product URL was created while importing. Review the catalogue before retrying; ordered imports may have added products before the conflict.',
          expectedCount: prepared.length,
          insertedCount: insertedCount ?? null,
          partialImport: insertedCount === undefined ? 'unknown' : insertedCount > 0,
        });
        return;
      }
      next(error);
    }
  } catch (error) {
    next(error);
  }
};
