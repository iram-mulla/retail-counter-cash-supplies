import mongoose from 'mongoose';
import { ENV } from '../config/env';
import { connectDB, redactConnectionError } from '../config/db';
import { Category } from '../models/Category';
import { Product } from '../models/Product';

const demoNotice =
  'MOCK DATA — illustrative example only. No vendor relationship, specification, currency compatibility, certification, price or availability is verified.';

export const categoryDefinitions = [
  {
    name: 'Counterfeit Note Detector Pens',
    slug: 'counterfeit-detector-pens',
    description:
      'DEMO CATEGORY — detector method, currency compatibility and performance require supplier verification. A detector pen is not conclusive counterfeit verification.',
    icon: 'ShieldCheck',
    imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
    displayOrder: 1,
  },
  {
    name: 'Money-Counting Elastic Bands',
    slug: 'money-counting-bands',
    description:
      'DEMO CATEGORY — material, dimensions, elasticity and suitability for banknotes require supplier verification.',
    icon: 'Layers',
    imageUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=600&q=80',
    displayOrder: 2,
  },
  {
    name: 'Duplicate Credit Card Slip Books',
    slug: 'duplicate-slip-books',
    description:
      'DEMO CATEGORY — paper, copy format and intended use require supplier and merchant verification. Manual imprinter slips may not suit current card workflows.',
    icon: 'FileText',
    imageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80',
    displayOrder: 3,
  },
  {
    name: 'Numbered Tamper-Evident Cash Bank Deposit Bags',
    slug: 'tamper-evident-deposit-bags',
    description:
      'DEMO CATEGORY — dimensions, closure, serialisation, tracking and receiving-institution requirements require verification.',
    icon: 'Lock',
    imageUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=600&q=80',
    displayOrder: 4,
  },
] as const;

// Demo-only stock statuses are intentionally varied so every Stock Availability
// filter option can be demonstrated with clearly labelled MOCK data. They are NOT
// supplier confirmations. Real vendor records must remain dataOrigin != 'demo'.
const products = [
  {
    sku: 'MOCK-PEN-001',
    slug: 'demo-note-screening-pen-standard',
    category: 'counterfeit-detector-pens',
    name: 'Demo Note-Screening Pen — Standard',
    priceRupees: 149,
    packQuantity: '1 illustrative pen',
    stockStatus: 'in_stock' as const,
    specifications: {
      'Detection technology': 'Illustrative chemical indicator; not validated',
      'Supported currency': 'Not verified — demo only',
      'Product dimensions': 'Illustrative: 135 x 15 mm',
      'Usage instructions': 'Follow actual supplier instructions; sample text only',
    },
    featured: true,
  },
  {
    sku: 'MOCK-PEN-002',
    slug: 'demo-note-screening-pen-counter-pack',
    category: 'counterfeit-detector-pens',
    name: 'Demo Note-Screening Pen — Counter Pack',
    priceRupees: 599,
    packQuantity: '5 illustrative pens',
    stockStatus: 'low_stock' as const,
    specifications: {
      'Detection technology': 'Illustrative chemical indicator; not validated',
      'Supported currency': 'Not verified — demo only',
      'Pack quantity': 'Illustrative: 5 pens',
      'Usage instructions': 'Follow actual supplier instructions; sample text only',
    },
    featured: false,
  },
  {
    sku: 'MOCK-PEN-003',
    slug: 'demo-note-screening-pen-office-pack',
    category: 'counterfeit-detector-pens',
    name: 'Demo Note-Screening Pen — Office Pack',
    priceRupees: 999,
    packQuantity: '10 illustrative pens',
    stockStatus: 'made_to_order' as const,
    specifications: {
      'Detection technology': 'Illustrative chemical indicator; not validated',
      'Supported currency': 'Not verified — demo only',
      'Pack quantity': 'Illustrative: 10 pens',
      'Usage instructions': 'Follow actual supplier instructions; sample text only',
    },
    featured: false,
  },
  {
    sku: 'MOCK-PEN-004',
    slug: 'demo-note-screening-pen-verification-sample',
    category: 'counterfeit-detector-pens',
    name: 'Demo Note-Screening Pen — Verification Sample',
    priceRupees: 249,
    packQuantity: '2 illustrative pens',
    stockStatus: 'unverified' as const,
    specifications: {
      'Detection technology': 'Illustrative chemical indicator; not validated',
      'Supported currency': 'Not verified — demo only',
      'Pack quantity': 'Illustrative: 2 pens',
      'Usage instructions': 'Follow actual supplier instructions; sample text only',
    },
    featured: false,
  },
  {
    sku: 'MOCK-BAND-001',
    slug: 'demo-currency-bands-assorted',
    category: 'money-counting-bands',
    name: 'Demo Currency Bands — Assorted',
    priceRupees: 199,
    packQuantity: '100 illustrative bands',
    stockStatus: 'in_stock' as const,
    specifications: {
      Material: 'Illustrative elastomer; composition not verified',
      'Length and width': 'Illustrative: 90 x 3 mm',
      Elasticity: 'Not tested — demo only',
      Colour: 'Assorted illustrative colours',
      'Currency compatibility': 'Not verified',
    },
    featured: true,
  },
  {
    sku: 'MOCK-BAND-002',
    slug: 'demo-currency-bands-wide',
    category: 'money-counting-bands',
    name: 'Demo Currency Bands — Wide',
    priceRupees: 299,
    packQuantity: '100 illustrative bands',
    stockStatus: 'low_stock' as const,
    specifications: {
      Material: 'Illustrative elastomer; composition not verified',
      'Length and width': 'Illustrative: 100 x 5 mm',
      Elasticity: 'Not tested — demo only',
      Colour: 'Illustrative blue',
      'Currency compatibility': 'Not verified',
    },
    featured: false,
  },
  {
    sku: 'MOCK-BAND-003',
    slug: 'demo-currency-bands-bulk',
    category: 'money-counting-bands',
    name: 'Demo Currency Bands — Bulk Pack',
    priceRupees: 799,
    packQuantity: '500 illustrative bands',
    stockStatus: 'made_to_order' as const,
    specifications: {
      Material: 'Illustrative elastomer; composition not verified',
      'Length and width': 'Illustrative: 90 x 3 mm',
      Elasticity: 'Not tested — demo only',
      Colour: 'Assorted illustrative colours',
      'Currency compatibility': 'Not verified',
    },
    featured: false,
  },
  {
    sku: 'MOCK-BAND-004',
    slug: 'demo-currency-bands-verification-sample',
    category: 'money-counting-bands',
    name: 'Demo Currency Bands — Verification Sample',
    priceRupees: 349,
    packQuantity: '100 illustrative bands',
    stockStatus: 'unverified' as const,
    specifications: {
      Material: 'Illustrative elastomer; composition not verified',
      'Length and width': 'Illustrative: 90 x 4 mm',
      Elasticity: 'Not tested — demo only',
      Colour: 'Assorted illustrative colours',
      'Currency compatibility': 'Not verified',
    },
    featured: false,
  },
  {
    sku: 'MOCK-SLIP-001',
    slug: 'demo-transaction-slip-book-duplicate',
    category: 'duplicate-slip-books',
    name: 'Demo Transaction Slip Book — Duplicate',
    priceRupees: 249,
    packQuantity: '1 illustrative book',
    stockStatus: 'in_stock' as const,
    specifications: {
      'Book dimensions': 'Illustrative: 100 x 200 mm',
      'Number of sheets': 'Illustrative: 50 sets',
      Format: 'Duplicate; not verified',
      Paper: 'Illustrative carbonless stock; not verified',
      Numbering: 'Illustrative sequence; not verified',
    },
    featured: true,
  },
  {
    sku: 'MOCK-SLIP-002',
    slug: 'demo-transaction-slip-book-triplicate',
    category: 'duplicate-slip-books',
    name: 'Demo Transaction Slip Book — Triplicate',
    priceRupees: 349,
    packQuantity: '1 illustrative book',
    stockStatus: 'low_stock' as const,
    specifications: {
      'Book dimensions': 'Illustrative: 100 x 200 mm',
      'Number of sheets': 'Illustrative: 50 sets',
      Format: 'Triplicate; not verified',
      Paper: 'Illustrative carbonless stock; not verified',
      Numbering: 'Illustrative sequence; not verified',
    },
    featured: false,
  },
  {
    sku: 'MOCK-SLIP-003',
    slug: 'demo-transaction-slip-book-numbered',
    category: 'duplicate-slip-books',
    name: 'Demo Transaction Slip Book — Numbered',
    priceRupees: 449,
    packQuantity: '2 illustrative books',
    stockStatus: 'made_to_order' as const,
    specifications: {
      'Book dimensions': 'Illustrative: 100 x 200 mm',
      'Number of sheets': 'Illustrative: 50 sets per book',
      Format: 'Duplicate; not verified',
      Paper: 'Illustrative carbonless stock; not verified',
      Numbering: 'Sequential numbering; illustrative only',
    },
    featured: false,
  },
  {
    sku: 'MOCK-SLIP-004',
    slug: 'demo-transaction-slip-book-verification-sample',
    category: 'duplicate-slip-books',
    name: 'Demo Transaction Slip Book — Verification Sample',
    priceRupees: 299,
    packQuantity: '1 illustrative book',
    stockStatus: 'unverified' as const,
    specifications: {
      'Book dimensions': 'Illustrative: 100 x 200 mm',
      'Number of sheets': 'Illustrative: 50 sets',
      Format: 'Duplicate; not verified',
      Paper: 'Illustrative carbonless stock; not verified',
      Numbering: 'Illustrative sequence; not verified',
    },
    featured: false,
  },
  {
    sku: 'MOCK-BAG-001',
    slug: 'demo-cash-deposit-bag-standard',
    category: 'tamper-evident-deposit-bags',
    name: 'Demo Cash Deposit Bag — Standard',
    priceRupees: 499,
    packQuantity: '10 illustrative bags',
    stockStatus: 'in_stock' as const,
    specifications: {
      'Bag dimensions': 'Illustrative: 230 x 300 mm',
      'Material and thickness': 'Illustrative polymer; not verified',
      'Sealing mechanism': 'Illustrative adhesive seal; not tested',
      'Serial number': 'Illustrative sequential print; not verified',
      Barcode: 'Not verified — demo only',
      'Tear-off receipt': 'Not verified — demo only',
    },
    featured: true,
  },
  {
    sku: 'MOCK-BAG-002',
    slug: 'demo-cash-deposit-bag-large',
    category: 'tamper-evident-deposit-bags',
    name: 'Demo Cash Deposit Bag — Large',
    priceRupees: 799,
    packQuantity: '10 illustrative bags',
    stockStatus: 'low_stock' as const,
    specifications: {
      'Bag dimensions': 'Illustrative: 300 x 400 mm',
      'Material and thickness': 'Illustrative polymer; not verified',
      'Sealing mechanism': 'Illustrative adhesive seal; not tested',
      'Serial number': 'Illustrative sequential print; not verified',
      Barcode: 'Not verified — demo only',
      'Additional pockets': 'Not verified — demo only',
    },
    featured: false,
  },
  {
    sku: 'MOCK-BAG-003',
    slug: 'demo-cash-deposit-bag-receipt',
    category: 'tamper-evident-deposit-bags',
    name: 'Demo Cash Deposit Bag — Receipt Style',
    priceRupees: 999,
    packQuantity: '20 illustrative bags',
    stockStatus: 'made_to_order' as const,
    specifications: {
      'Bag dimensions': 'Illustrative: 230 x 300 mm',
      'Material and thickness': 'Illustrative polymer; not verified',
      'Sealing mechanism': 'Illustrative adhesive seal; not tested',
      'Serial number': 'Illustrative sequential print; not verified',
      Barcode: 'Not verified — demo only',
      'Tear-off receipt': 'Illustrative feature; not verified',
    },
    featured: false,
  },
  {
    sku: 'MOCK-BAG-004',
    slug: 'demo-cash-deposit-bag-verification-sample',
    category: 'tamper-evident-deposit-bags',
    name: 'Demo Cash Deposit Bag — Verification Sample',
    priceRupees: 599,
    packQuantity: '10 illustrative bags',
    stockStatus: 'unverified' as const,
    specifications: {
      'Bag dimensions': 'Illustrative: 250 x 320 mm',
      'Material and thickness': 'Illustrative polymer; not verified',
      'Sealing mechanism': 'Illustrative adhesive seal; not tested',
      'Serial number': 'Illustrative sequential print; not verified',
      Barcode: 'Not verified — demo only',
      'Tear-off receipt': 'Illustrative feature; not verified',
    },
    featured: false,
  },
] as const;

export function assertDemoSeedEnvironment(nodeEnv: string, mongoUri: string): void {
  if (nodeEnv !== 'development' && nodeEnv !== 'test') {
    throw new Error('Demo seeding is allowed only when NODE_ENV is development or test.');
  }

  let databaseUrl: URL;
  try {
    databaseUrl = new URL(mongoUri);
  } catch {
    throw new Error('Demo seeding requires a valid local MongoDB URI.');
  }

  if (
    databaseUrl.protocol !== 'mongodb:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(databaseUrl.hostname)
  ) {
    throw new Error('Demo seeding is restricted to a local MongoDB instance; remote databases are blocked.');
  }
}

function isExistingDemoProduct(product: object): boolean {
  const dataOrigin = 'dataOrigin' in product ? product.dataOrigin : undefined;
  const disclaimer = 'disclaimer' in product ? product.disclaimer : undefined;
  const sku = 'sku' in product ? product.sku : undefined;

  if (dataOrigin === 'demo') return true;
  return (
    dataOrigin === undefined &&
    typeof sku === 'string' &&
    sku.startsWith('MOCK-') &&
    typeof disclaimer === 'string' &&
    disclaimer.startsWith('Demonstration data only.')
  );
}

export async function seedData(): Promise<void> {
  assertDemoSeedEnvironment(ENV.NODE_ENV, ENV.MONGODB_URI);

  try {
    await connectDB();
    console.log('[Seed] Connected to local development/test MongoDB. Upserting demo data only.');

    const categoryIds: Record<string, string> = {};
    for (const definition of categoryDefinitions) {
      const category = await Category.findOneAndUpdate(
        { slug: definition.slug },
        { $setOnInsert: { ...definition, isActive: true } },
        { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      categoryIds[definition.slug] = category._id.toString();
    }

    for (const definition of products) {
      const category = categoryDefinitions.find((item) => item.slug === definition.category);
      if (!category) throw new Error(`Unknown category for demonstration SKU ${definition.sku}`);

      const existing = await Product.collection.findOne(
        { sku: definition.sku },
        { projection: { _id: 1, dataOrigin: 1, disclaimer: 1, sku: 1, slug: 1 } }
      );

      if (existing && !isExistingDemoProduct(existing)) {
        throw new Error(
          `Refusing to overwrite non-demo product ${definition.sku}. Review the conflicting record manually.`
        );
      }

      const filter = existing ? { _id: existing._id } : { sku: definition.sku };
      const product = await Product.findOneAndUpdate(
        filter,
        {
          $set: {
            name: definition.name,
            slug: existing?.slug || definition.slug,
            category: categoryIds[definition.category],
            brand: 'RCS Demo Range',
            sku: definition.sku,
            dataOrigin: 'demo',
            shortDescription: `Illustrative ${category.name.toLowerCase()} sample for catalogue demonstrations. Demo availability status is illustrative only, not supplier-verified.`,
            description: `${demoNotice} Demo stock statuses exist only to demonstrate the Stock Availability filters; they are not supplier confirmations. Use this record to demonstrate catalogue browsing, filtering, comparison and enquiries only.`,
            images: [],
            pricePaise: definition.priceRupees * 100,
            priceAvailable: true,
            currency: 'INR',
            packQuantity: definition.packQuantity,
            minOrderQuantity: 1,
            // Demo-only status for UI/filter demonstration. Never overwrite non-demo records.
            stockStatus: definition.stockStatus,
            specifications: definition.specifications,
            isFeatured: definition.featured,
            status: 'active',
            disclaimer: demoNotice,
          },
        },
        { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      console.log(`[Seed] Upserted ${product.sku} as demo data.`);
    }

    console.log('[Seed] Complete. No users, enquiries or non-demo products were changed.');
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  void seedData().catch((error: unknown) => {
    console.error('[Seed] Refused or failed:', JSON.stringify(redactConnectionError(error)));
    process.exitCode = 1;
  });
}
