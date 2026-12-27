export interface AdminProductFormValues {
  name: string;
  brand: string;
  sku: string;
  vendorReference: string;
  category: string;
  shortDescription: string;
  description: string;
  price: number;
  packQuantity: string;
  minOrderQuantity: number;
  stockStatus: string;
  status: string;
  isFeatured: boolean;
  images: string[];
  specifications: Array<{ key: string; value: string }>;
}

export function buildAdminProductPayload(values: AdminProductFormValues) {
  const specifications: Record<string, string> = {};
  for (const entry of values.specifications) {
    const key = entry.key.trim();
    if (key) specifications[key] = entry.value.trim();
  }

  return {
    name: values.name.trim(),
    brand: values.brand.trim(),
    sku: values.sku.trim().toUpperCase(),
    vendorReference: values.vendorReference.trim(),
    category: values.category,
    shortDescription: values.shortDescription.trim(),
    description: values.description.trim(),
    price: values.price,
    currency: 'INR',
    packQuantity: values.packQuantity.trim(),
    minOrderQuantity: values.minOrderQuantity,
    stockStatus: values.stockStatus,
    status: values.status,
    isFeatured: values.isFeatured,
    images: values.images.map((image) => image.trim()).filter(Boolean),
    specifications,
  };
}

export const PRODUCT_CSV_TEMPLATE =
  'name,category,brand,sku,vendorReference,description,shortDescription,images,price,currency,packQuantity,minOrderQuantity,stockStatus,specifications,isFeatured,status\r\n';
