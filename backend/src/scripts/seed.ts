import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { Category } from '../models/Category';
import { Product } from '../models/Product';

const categoryDefinitions = [
  {
    name: 'Counterfeit Note Detector Pens',
    slug: 'counterfeit-detector-pens',
    description:
      'Demonstration category for retail cash counters. Detector methods, substrate compatibility and performance must be confirmed with the supplier; a pen must not be treated as conclusive counterfeit verification.',
    icon: 'ShieldCheck',
    imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
    displayOrder: 1,
  },
  {
    name: 'Money-Counting Elastic Bands',
    slug: 'money-counting-bands',
    description:
      'Demonstration category for organising cash-handling supplies. Material, dimensions, elasticity and suitability for Indian banknotes have not been verified.',
    icon: 'Layers',
    imageUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=600&q=80',
    displayOrder: 2,
  },
  {
    name: 'Duplicate Credit Card Slip Books',
    slug: 'duplicate-slip-books',
    description:
      'Demonstration category for manual transaction records. Confirm format and merchant requirements; manual imprinter slips are not represented as universally accepted for current card transactions.',
    icon: 'FileText',
    imageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80',
    displayOrder: 3,
  },
  {
    name: 'Numbered Tamper-Evident Cash Bank Deposit Bags',
    slug: 'tamper-evident-deposit-bags',
    description:
      'Demonstration category for cash deposits and business cash transfers. Tamper-evident features, dimensions, serialisation and acceptance requirements must be verified with the supplier and receiving institution.',
    icon: 'Lock',
    imageUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=600&q=80',
    displayOrder: 4,
  },
];

const products = [
  { sku: 'MOCK-PEN-001', category: 'counterfeit-detector-pens', slug: 'mock-drimark-detector-pen', brand: 'Dri Mark', priceRupees: 1499, featured: true },
  { sku: 'MOCK-PEN-002', category: 'counterfeit-detector-pens', slug: 'mock-safescan-detector-pen', brand: 'Safescan', priceRupees: 1299, featured: false },
  { sku: 'MOCK-PEN-003', category: 'counterfeit-detector-pens', slug: 'mock-controltek-detector-pen', brand: 'CONTROLTEK', priceRupees: 1799, featured: false },
  { sku: 'MOCK-BAND-001', category: 'money-counting-bands', slug: 'mock-quill-cash-bands', brand: 'Quill', priceRupees: 499, featured: true },
  { sku: 'MOCK-BAND-002', category: 'money-counting-bands', slug: 'mock-cassida-cash-bands', brand: 'Cassida', priceRupees: 799, featured: false },
  { sku: 'MOCK-BAND-003', category: 'money-counting-bands', slug: 'mock-royal-cash-bands', brand: 'Royal Sovereign', priceRupees: 599, featured: false },
  { sku: 'MOCK-SLIP-001', category: 'duplicate-slip-books', slug: 'mock-ncr-slip-book', brand: 'NCR', priceRupees: 1199, featured: true },
  { sku: 'MOCK-SLIP-002', category: 'duplicate-slip-books', slug: 'mock-rediform-slip-book', brand: 'Rediform', priceRupees: 1599, featured: false },
  { sku: 'MOCK-BAG-001', category: 'tamper-evident-deposit-bags', slug: 'mock-controltek-deposit-bag', brand: 'CONTROLTEK', priceRupees: 2499, featured: true },
  { sku: 'MOCK-BAG-002', category: 'tamper-evident-deposit-bags', slug: 'mock-securit-deposit-bag', brand: 'Securit', priceRupees: 2799, featured: false },
];

const seedData = async (): Promise<void> => {
  try {
    await connectDB();
    console.log('[Seed] Connected. Updating the four demonstration categories without deleting records.');

    const categoryIds: Record<string, string> = {};
    for (const definition of categoryDefinitions) {
      const category = await Category.findOneAndUpdate(
        { slug: definition.slug },
        { $set: { ...definition, isActive: true } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      categoryIds[definition.slug] = category._id.toString();
    }

    for (const definition of products) {
      const existing = await Product.findOne({ sku: definition.sku }).select('slug');
      const category = categoryDefinitions.find((item) => item.slug === definition.category);
      if (!category) throw new Error(`Unknown category for demonstration SKU ${definition.sku}`);

      const categoryLabel = category.name;
      const product = await Product.findOneAndUpdate(
        { sku: definition.sku },
        {
          $set: {
            name: `${categoryLabel} — Demonstration Sample ${definition.sku.slice(-2)}`,
            slug: existing?.slug || definition.slug,
            category: categoryIds[definition.category],
            brand: definition.brand,
            sku: definition.sku,
            shortDescription: `Illustrative catalogue entry for ${categoryLabel.toLowerCase()}. Supplier details are not yet verified.`,
            description:
              'Demonstration catalogue listing for Indian B2B procurement. Supplier specifications, compatibility, pack quantity and availability have not been verified. Please confirm these details before purchase.',
            images: [],
            pricePaise: definition.priceRupees * 100,
            priceAvailable: true,
            currency: 'INR',
            packQuantity: 'To be confirmed with supplier',
            minOrderQuantity: 1,
            stockStatus: 'out_of_stock',
            specifications: {
              'Supplier data status': 'Not verified; confirm product specifications before purchase.',
            },
            isFeatured: definition.featured,
            status: 'active',
            disclaimer:
              'Demonstration data only. The INR price is illustrative and is not a supplier quote. Confirm specifications, availability, applicable taxes, shipping and other charges before ordering. No regulatory or bank approval is claimed.',
          },
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      console.log(`[Seed] Updated ${product.sku} with an illustrative INR price.`);
    }

    console.log('[Seed] Complete. Existing users and enquiries were left unchanged.');
    await mongoose.disconnect();
  } catch (error) {
    console.error('[Seed] Error during seeding:', error);
    process.exitCode = 1;
    await mongoose.disconnect();
  }
};

void seedData();
