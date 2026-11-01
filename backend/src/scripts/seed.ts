import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User } from '../models/User';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { Enquiry } from '../models/Enquiry';

const seedData = async () => {
  try {
    await connectDB();
    console.log('[Seed] Connected to database. Purging old sample data...');

    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Enquiry.deleteMany({}),
    ]);

    console.log('[Seed] Creating demo users (Admin & Customer)...');
    const adminUser = await User.create({
      name: 'System Administrator',
      email: 'admin@retailcashsupplies.demo',
      password: 'AdminPass123!',
      role: 'admin',
      companyName: 'Retail Counter Supplies HQ',
      phone: '+1 (800) 555-0199',
    });

    const customerUser = await User.create({
      name: 'Sarah Jenkins',
      email: 'buyer@apexretail.demo',
      password: 'CustomerPass123!',
      role: 'customer',
      companyName: 'Apex Retail Stores Ltd',
      phone: '+1 (555) 234-5678',
    });

    console.log(`[Seed] Created Admin: ${adminUser.email} and Customer: ${customerUser.email}`);

    console.log('[Seed] Seeding product categories...');
    const categories = await Category.create([
      {
        name: 'Counterfeit Note Detector Pens',
        slug: 'counterfeit-detector-pens',
        description:
          'Chemical and UV verification pens designed to assist cashiers in identifying counterfeit paper-based currency. (Demonstration Notice: Chemical detector pens react to starch in standard wood pulp paper; they do not guarantee detection of sophisticated polymer or chemical-treated counterfeits).',
        icon: 'ShieldCheck',
        imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
        displayOrder: 1,
        isActive: true,
      },
      {
        name: 'Money-Counting Elastic Bands',
        slug: 'money-counting-bands',
        description:
          'High-resilience natural and synthetic rubber bands manufactured for high-frequency cash teller sorting, banking bundle strapping, and multi-denomination currency grouping.',
        icon: 'Layers',
        imageUrl: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=600&q=80',
        displayOrder: 2,
        isActive: true,
      },
      {
        name: 'Duplicate Credit Card Slip Books',
        slug: 'duplicate-slip-books',
        description:
          'Carbonless NCR 2-part and 3-part transaction books designed for manual credit card imprinters, emergency offline point-of-sale processing, and retail audit archives.',
        icon: 'FileText',
        imageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80',
        displayOrder: 3,
        isActive: true,
      },
      {
        name: 'Numbered Tamper-Evident Cash Bank Deposit Bags',
        slug: 'tamper-evident-deposit-bags',
        description:
          'Heavy-duty security deposit envelopes featuring tamper-evident void tape, sequential barcode serialization, and tear-off audit receipts for armored transport and bank drops.',
        icon: 'Lock',
        imageUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=600&q=80',
        displayOrder: 4,
        isActive: true,
      },
    ]);

    const catMap: Record<string, mongoose.Types.ObjectId> = {};
    categories.forEach((cat) => {
      catMap[cat.slug] = cat._id as mongoose.Types.ObjectId;
    });

    console.log('[Seed] Seeding sample products across all 4 categories...');
    const products = await Product.create([
      // Category 1: Detector Pens
      {
        name: 'QuickCheck Dual-Spectrum Counterfeit Detector Pen',
        slug: 'quickcheck-dual-spectrum-detector-pen',
        category: catMap['counterfeit-detector-pens'],
        brand: 'QuickCheck',
        sku: 'QCK-PEN-01',
        shortDescription: 'Dual-action chemical indicator pen with integrated 365nm UV verification LED in the cap.',
        description:
          'The QuickCheck Dual-Spectrum Pen delivers rapid verification for front-counter retail cashiers. Formulated with a specialized iodine-based reagent, the marker leaves a light amber mark on genuine cotton-linen currency paper that fades away over time, while turning dark purple/black on suspect wood-pulp paper. The integrated 365nm UV LED cap aids in checking fluorescent security threads.\n\nDisclaimer: Chemical pens detect starch found in standard copy paper. They are an auxiliary verification tool and do not guarantee 100% detection of counterfeit notes or polymer currencies.',
        images: [
          'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1583521214690-73421a1829a9?auto=format&fit=crop&w=800&q=80',
        ],
        price: 14.5,
        currency: 'USD',
        packQuantity: 'Pack of 5 Pens',
        minOrderQuantity: 2,
        stockStatus: 'in_stock',
        isFeatured: true,
        status: 'active',
        specifications: {
          'Detection Method': 'Chemical Reagent + UV LED (365nm)',
          'Substrate Compatibility': 'Cotton-linen fiber paper currency (USD, GBP, EUR legacy paper)',
          'Drying Time': 'Immediate (3-5 seconds)',
          'Cap Type': 'UV LED Illuminator with Push Button',
          'Body Material': 'Recyclable High-Impact Polypropylene',
          'Shelf Life': 'Estimated 18 Months Unopened',
        },
        disclaimer:
          'Demonstration Data: Illustrative B2B wholesale pricing. Chemical reaction requires starch-free currency paper; not designed for polymer banknotes.',
      },
      {
        name: 'UltraMark Commercial Pocket Detector Marker',
        slug: 'ultramark-commercial-detector-marker',
        category: catMap['counterfeit-detector-pens'],
        brand: 'UltraMark',
        sku: 'UMK-MKR-10',
        shortDescription: 'Reliable point-of-sale currency inspection pen with durable chisel-tip applicator.',
        description:
          'Designed for high-throughput supermarket and hospitality checkout lanes. Formulated to produce clear, easily legible chemical reactions within two seconds. Features a durable chisel nib that prevents fraying even after thousands of applications on rough paper banknotes.',
        images: [
          'https://images.unsplash.com/photo-1583521214690-73421a1829a9?auto=format&fit=crop&w=800&q=80',
        ],
        price: 19.99,
        currency: 'USD',
        packQuantity: 'Box of 10 Pens',
        minOrderQuantity: 1,
        stockStatus: 'in_stock',
        isFeatured: false,
        status: 'active',
        specifications: {
          'Detection Method': 'Iodine Chemical Reaction',
          'Substrate Compatibility': 'Paper Banknotes',
          'Nib Style': 'Chisel Point Felt Tip',
          'Body Material': 'Molded Plastic with Pocket Clip',
          'Pack Packaging': 'Retail Counter Display Box',
          'Shelf Life': '12 Months',
        },
        disclaimer: 'Demonstration Data: Illustrative sample item.',
      },
      {
        name: 'SafeCount Pro Dual-Tip Sensor Pen',
        slug: 'safecount-pro-dual-tip-sensor-pen',
        category: catMap['counterfeit-detector-pens'],
        brand: 'SafeCount',
        sku: 'SFC-DT-02',
        shortDescription: 'Dual-tip pen featuring chemical reagent on one end and magnetic ink sensor on the other.',
        description:
          'A hybrid retail counter tool featuring a chemical marker tip combined with a battery-powered magnetic ink test tip to verify magnetic iron oxide pigments used in genuine banknote engraving.',
        images: [
          'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
        ],
        price: 24.0,
        currency: 'USD',
        packQuantity: 'Pack of 2 Units',
        minOrderQuantity: 1,
        stockStatus: 'low_stock',
        isFeatured: true,
        status: 'active',
        specifications: {
          'Detection Method': 'Chemical Reagent + Magnetic Ink Sensor',
          'Substrate Compatibility': 'Magnetic engraved currency notes',
          'Power Source': '2x LR44 Button Batteries (Included)',
          'Indicator': 'Beep & Green LED upon magnetic detection',
          'Shelf Life': '24 Months',
        },
        disclaimer: 'Demonstration Data: Auxiliary detection tool only.',
      },

      // Category 2: Money-Counting Elastic Bands
      {
        name: 'CashWrap Size 32 High-Elasticity Rubber Bands',
        slug: 'cashwrap-size-32-rubber-bands',
        category: catMap['money-counting-bands'],
        brand: 'CashWrap',
        sku: 'CWR-BND-32',
        shortDescription: 'Premium natural rubber elastic bands calibrated for 100-note currency straps.',
        description:
          'Manufactured from 85% natural crepe rubber to ensure maximum elongation without snapping or damaging banknote edges. Calibrated dimensions ensure snug containment of 100-note bundles without creasing paper or leaving sticky residue during long-term vault retention.',
        images: [
          'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=800&q=80',
        ],
        price: 8.75,
        currency: 'USD',
        packQuantity: '500g Dispenser Box (~850 bands)',
        minOrderQuantity: 5,
        stockStatus: 'in_stock',
        isFeatured: true,
        status: 'active',
        specifications: {
          'Standard Size': 'Size 32 (3" x 1/8")',
          'Rubber Content': '85% Natural Pure Latex Compound',
          'Elongation Limit': '700% Tensile Yield',
          'Color': 'Standard Amber Tan',
          'Bundle Capacity': '50 - 100 Banknotes',
          'Packaging': 'Resealable moisture-barrier carton',
        },
        disclaimer: 'Demonstration Data: Illustrative B2B wholesale pricing.',
      },
      {
        name: 'BankSecure Color-Coded Cash Strap Bands - Size 38',
        slug: 'banksecure-color-coded-strap-bands-size-38',
        category: catMap['money-counting-bands'],
        brand: 'BankSecure',
        sku: 'BSC-BND-38',
        shortDescription: 'Multi-color teller bands for fast denomination identification and vault audits.',
        description:
          'Pre-sorted in standard banking denomination hues (Red, Blue, Green, Yellow). Allows immediate visual auditing of wrapped currency bricks and prevents cross-denomination sorting errors in busy cash centers.',
        images: [
          'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=800&q=80',
        ],
        price: 16.5,
        currency: 'USD',
        packQuantity: '1kg Heavy Pack (~1,600 bands)',
        minOrderQuantity: 2,
        stockStatus: 'in_stock',
        isFeatured: false,
        status: 'active',
        specifications: {
          'Standard Size': 'Size 38 (3.5" x 1/8")',
          'Color Coding': 'Red, Blue, Green, Yellow assortment',
          'Elongation Limit': '650% High Recovery',
          'Rubber Content': 'Natural Rubber with synthetic dye stabilizers',
          'Bundle Capacity': '100 - 200 Banknotes',
        },
        disclaimer: 'Demonstration Data: Color codes are illustrative.',
      },
      {
        name: 'TellerPro Ozone-Resistant Synthetic Bands - Size 64',
        slug: 'tellerpro-synthetic-bands-size-64',
        category: catMap['money-counting-bands'],
        brand: 'TellerPro',
        sku: 'TPR-BND-64',
        shortDescription: 'Synthetic latex-free polymer bands for long-term safe deposit and archive vaults.',
        description:
          'Specially formulated for bank archives and secure vaults where traditional rubber bands degrade and turn brittle. Completely latex-free, non-stick, and resistant to UV, ozone, and humidity fluctuations.',
        images: [
          'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=800&q=80',
        ],
        price: 12.2,
        currency: 'USD',
        packQuantity: '450g Pack (~400 bands)',
        minOrderQuantity: 3,
        stockStatus: 'made_to_order',
        isFeatured: false,
        status: 'active',
        specifications: {
          'Standard Size': 'Size 64 (3.5" x 1/4" wide)',
          'Material': 'Synthetic EPDM / Latex-Free Polymer',
          'Aging Resistance': 'Up to 5 Years without brittleness',
          'Non-Staining': 'Guaranteed residue-free on currency fibers',
          'Bundle Capacity': '200+ Banknotes or Coin Bags',
        },
        disclaimer: 'Demonstration Data: Illustrative sample specs.',
      },

      // Category 3: Duplicate Credit Card Slip Books
      {
        name: 'TransactPro 2-Part NCR Carbonless Imprinter Books',
        slug: 'transactpro-2-part-ncr-imprinter-books',
        category: catMap['duplicate-slip-books'],
        brand: 'TransactPro',
        sku: 'TPR-SLP-02',
        shortDescription: '50-set duplicate carbonless slip books with sequential 6-digit red audit numbers.',
        description:
          'Ideal for retail stores, hotels, and restaurants as an essential fail-safe backup for POS power outages and offline terminal transactions. Features high-sensitivity micro-encapsulated NCR coating for crisp mechanical imprinter impressions without messy carbon sheets.',
        images: [
          'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
        ],
        price: 32.0,
        currency: 'USD',
        packQuantity: 'Box of 10 Books (500 sets total)',
        minOrderQuantity: 1,
        stockStatus: 'in_stock',
        isFeatured: true,
        status: 'active',
        specifications: {
          'Part Count': '2-Part Duplicate (White Top, Canary Copy)',
          'Paper Weight': '56 GSM Top / 57 GSM Bottom Carbonless',
          'Sets Per Book': '50 Pre-bound sets',
          'Numbering': 'Sequential 6-Digit Pre-printed Red Audit Codes',
          'Binding': 'Perforated tear-strip with wrap-around cover board',
          'Imprinter Compatibility': 'Standard Addressograph / Bartizan flatbed imprinters',
        },
        disclaimer: 'Demonstration Data: Illustrative B2B wholesale pricing.',
      },
      {
        name: 'CounterRecord 3-Part Triplicate Transaction Books',
        slug: 'counterrecord-3-part-triplicate-books',
        category: catMap['duplicate-slip-books'],
        brand: 'CounterRecord',
        sku: 'CRD-SLP-03',
        shortDescription: 'Triplicate audit books: Merchant Copy, Customer Receipt, and Bank Settlement Copy.',
        description:
          'Comprehensive 3-ply transaction slips providing dedicated colored receipts for the merchant file, customer confirmation, and bank audit deposit. Pre-printed with merchant signature and authorization code boxes.',
        images: [
          'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
        ],
        price: 28.5,
        currency: 'USD',
        packQuantity: 'Box of 5 Books (250 sets total)',
        minOrderQuantity: 2,
        stockStatus: 'in_stock',
        isFeatured: false,
        status: 'active',
        specifications: {
          'Part Count': '3-Part Triplicate (White, Canary, Pink)',
          'Paper Quality': 'Premium NCR CFB / CF Sheets',
          'Sets Per Book': '50 sets with protective flap',
          'Imprint Method': 'Manual Roller / Stylus Ballpoint',
          'Slip Dimensions': '3.25" x 7.875" standard',
        },
        disclaimer: 'Demonstration Data: Illustrative sample item.',
      },
      {
        name: 'SwiftReceipt Compact Offline Payment Record Books',
        slug: 'swiftreceipt-compact-offline-books',
        category: catMap['duplicate-slip-books'],
        brand: 'SwiftReceipt',
        sku: 'SWR-SLP-20',
        shortDescription: 'Pocket-sized emergency transaction record pads for delivery drivers and pop-up events.',
        description:
          'Compact carbonless receipt books designed for mobile retail, outdoor trade stalls, and delivery courier payment confirmations. Fits into front apron pockets.',
        images: [
          'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
        ],
        price: 48.0,
        currency: 'USD',
        packQuantity: 'Carton of 20 Books (1,000 sets total)',
        minOrderQuantity: 1,
        stockStatus: 'low_stock',
        isFeatured: false,
        status: 'active',
        specifications: {
          'Part Count': '2-Part Duplicate',
          'Pad Dimensions': '4.25" x 6.5"',
          'Sets Per Pad': '50 numbered leaves',
          'Cover Style': 'Heavy Kraft heavy-duty moisture board',
        },
        disclaimer: 'Demonstration Data: Illustrative sample item.',
      },

      // Category 4: Numbered Tamper-Evident Cash Bank Deposit Bags
      {
        name: 'VaultGuard Level-4 Void Tamper-Evident Deposit Bags (9" x 12")',
        slug: 'vaultguard-level-4-void-deposit-bags-9x12',
        category: catMap['tamper-evident-deposit-bags'],
        brand: 'VaultGuard',
        sku: 'VGD-BAG-0912',
        shortDescription: 'Bank-grade security deposit envelopes with high-contrast VOID adhesive tape and tear-off receipt.',
        description:
          'The industry standard for retail night drop deposits and armored car cash transfers. Utilizes advanced temperature-sensitive VOID tape: any attempt to open via mechanical peeling, heat lamps, or freezing agents triggers an irreversible red VOID graphic across the seal. Each bag is sequentially numbered with matching Code 128 barcodes on both the body and perforated cashier receipt.',
        images: [
          'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
        ],
        price: 42.5,
        currency: 'USD',
        packQuantity: 'Box of 100 Bags',
        minOrderQuantity: 1,
        stockStatus: 'in_stock',
        isFeatured: true,
        status: 'active',
        specifications: {
          'Dimensions': '9" Width x 12" Height',
          'Film Thickness': '65 Micron Heavy-Duty Co-extruded Polyethylene',
          'Tamper Mechanism': 'High-Tack Void Adhesive (Heat, Cold & Solvent Sensitive)',
          'Serialization': 'Sequential 8-Digit Numeration with Code 128 Barcode',
          'Receipt': 'Perforated Top Tear-Off Audit Stub',
          'Writable Panel': 'Ballpoint-friendly white write-on blocks for denomination totals',
        },
        disclaimer: 'Demonstration Data: Illustrative B2B wholesale pricing. Conforms to generic security packaging dimensions.',
      },
      {
        name: 'SecureDrop Heavy-Duty Armored Courier Transit Bags (12" x 16")',
        slug: 'securedrop-heavy-duty-courier-transit-bags-12x16',
        category: catMap['tamper-evident-deposit-bags'],
        brand: 'SecureDrop',
        sku: 'SDR-BAG-1216',
        shortDescription: 'High-capacity bank transit bags featuring side-weld micro-print security borders.',
        description:
          'Engineered for large-volume retail cash offices and bank branch transfers. Accommodates up to 2,000 notes or mixed cash bundles. Features micro-printed serrated edge seams that cannot be sliced open and resealed without immediate visual destruction.',
        images: [
          'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
        ],
        price: 89.0,
        currency: 'USD',
        packQuantity: 'Box of 250 Bags',
        minOrderQuantity: 1,
        stockStatus: 'in_stock',
        isFeatured: false,
        status: 'active',
        specifications: {
          'Dimensions': '12" Width x 16" Height',
          'Film Thickness': '75 Micron Multi-Layer Extrusion',
          'Tamper Mechanism': 'Chemical & Heat Responsive Void Line',
          'Side Seam': 'Micro-printed indented serrated safety weld',
          'Capacity': 'Approx. 2,000 Banknotes or Multiple Straps',
        },
        disclaimer: 'Demonstration Data: Illustrative sample item.',
      },
      {
        name: 'SafeLocker Dual-Pocket Cash & Cheque Security Envelopes (10" x 15")',
        slug: 'safelocker-dual-pocket-cash-cheque-envelopes-10x15',
        category: catMap['tamper-evident-deposit-bags'],
        brand: 'SafeLocker',
        sku: 'SLK-BAG-1015',
        shortDescription: 'Two-compartment security bags keeping currency and deposit slips physically segregated.',
        description:
          'Allows retail cashiers to keep coin/currency in the main tamper-evident pouch while enclosing deposit slips and cheques in the external sealed clear slip-pocket, accelerating bank teller audit processing.',
        images: [
          'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
        ],
        price: 54.0,
        currency: 'USD',
        packQuantity: 'Box of 100 Bags',
        minOrderQuantity: 2,
        stockStatus: 'in_stock',
        isFeatured: false,
        status: 'active',
        specifications: {
          'Dimensions': '10" Width x 15" Height',
          'Compartments': '2 (Main Cash Pouch + Outer Cheque Pocket)',
          'Tamper Seal': 'Tamper-Evident Self-Sealing Void Tape',
          'Barcode Format': 'Dual matching barcodes for bank scan matching',
        },
        disclaimer: 'Demonstration Data: Illustrative sample item.',
      },
    ]);

    console.log(`[Seed] Successfully seeded ${products.length} products.`);

    console.log('[Seed] Seeding sample customer enquiries...');
    await Enquiry.create([
      {
        customerName: 'Sarah Jenkins',
        businessName: 'Apex Retail Stores Ltd',
        email: 'buyer@apexretail.demo',
        phone: '+1 (555) 234-5678',
        productId: products[0]._id,
        productName: products[0].name,
        requiredQuantity: 25,
        message:
          'We operate 14 supermarket checkout registers and would like to place an initial bulk order for the QuickCheck dual-spectrum pens. Could you please confirm estimated shipping lead times and volume tier pricing for 50+ units?',
        status: 'pending',
        adminNotes: '',
      },
      {
        customerName: 'Marcus Vance',
        businessName: 'Metro Cash Management Services',
        email: 'mvance@metrocash.demo',
        phone: '+1 (555) 876-5432',
        productId: products[9]._id,
        productName: products[9].name,
        requiredQuantity: 100,
        message:
          'Inquiring regarding custom company branding on the VaultGuard 9x12 tamper-evident deposit bags. Do you provide custom barcode ranges and logo imprinting on orders above 1,000 units?',
        status: 'reviewed',
        adminNotes: 'Contacted Marcus by phone on 01/11 to discuss custom plate printing charges.',
      },
    ]);

    console.log('[Seed] Seed script execution complete! Database is fully initialized.');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error during seeding:', error);
    process.exit(1);
  }
};

seedData();
