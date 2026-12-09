import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AuditLogEntry,
  Branch,
  Product,
  SaleReceipt,
  Shift,
  StockMovement,
  SubscriptionState,
  UserRole,
} from '../src/shared/posLogic';

export interface StoredStaffUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  branchId: string;
  passwordHash: string;
  active: boolean;
  createdAt: string;
}

export interface PosDatabase {
  ownerClaimed: boolean;
  businessName: string;
  subscription: SubscriptionState;
  branches: Branch[];
  users: StoredStaffUser[];
  products: Product[];
  shifts: Shift[];
  sales: SaleReceipt[];
  stockMovements: StockMovement[];
  auditLogs: AuditLogEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'pos-db.json');

function createSeedDatabase(): PosDatabase {
  const now = new Date().toISOString();
  const branchMain: Branch = {
    id: 'br-chilonzor',
    name: 'Chilonzor Flagman Filiali',
    address: 'Toshkent sh., Chilonzor tumani, Bunyodkor shoh ko‘chasi 42',
    phone: '+998 71 200 45 00',
    active: true,
    createdAt: now,
  };

  const products: Product[] = [
    {
      id: 'prod-latte',
      sku: 'COF-101',
      barcode: '478001100101',
      name: 'Muzli Karamel Latte 350ml',
      category: 'Qahva va Ichimliklar',
      unit: 'porsiya',
      costPrice: 12500,
      salePrice: 34000,
      stock: 48,
      minStock: 10,
      imageUrl: '/src/assets/images/product_espresso_1796812969948.jpg',
      active: true,
      updatedAt: now,
    },
    {
      id: 'prod-croissant',
      sku: 'BAK-204',
      barcode: '478001100204',
      name: 'Fransuzcha Sariyog‘li Kruassan',
      category: 'Pishiriqlar',
      unit: 'dona',
      costPrice: 9000,
      salePrice: 26000,
      stock: 24,
      minStock: 8,
      imageUrl: '/src/assets/images/product_croissant_1796812970696.jpg',
      active: true,
      updatedAt: now,
    },
    {
      id: 'prod-olive',
      sku: 'GRO-309',
      barcode: '478001100309',
      name: 'Extra Virgin Zaytun Yog‘i 500ml',
      category: 'Oziq-ovqat',
      unit: 'dona',
      costPrice: 78000,
      salePrice: 118000,
      stock: 16,
      minStock: 5,
      imageUrl: '/src/assets/images/product_olive_oil_1796812971072.jpg',
      active: true,
      updatedAt: now,
    },
    {
      id: 'prod-headphones',
      sku: 'ELC-412',
      barcode: '478001100412',
      name: 'Simsiz Studiya Quloqchini Pro',
      category: 'Elektronika',
      unit: 'dona',
      costPrice: 420000,
      salePrice: 640000,
      stock: 7,
      minStock: 3,
      imageUrl: '/src/assets/images/product_headphones_1796812971134.jpg',
      active: true,
      updatedAt: now,
    },
    {
      id: 'prod-espresso-beans',
      sku: 'COF-105',
      barcode: '478001100105',
      name: 'Arabika Qovurilgan Qahva Doni 1kg',
      category: 'Qahva va Ichimliklar',
      unit: 'kg',
      costPrice: 165000,
      salePrice: 245000,
      stock: 12,
      minStock: 4,
      active: true,
      updatedAt: now,
    },
    {
      id: 'prod-matcha',
      sku: 'COF-108',
      barcode: '478001100108',
      name: 'Yaponcha Matcha Tonik 300ml',
      category: 'Qahva va Ichimliklar',
      unit: 'porsiya',
      costPrice: 15000,
      salePrice: 38000,
      stock: 30,
      minStock: 8,
      active: true,
      updatedAt: now,
    },
    {
      id: 'prod-cheesecake',
      sku: 'BAK-210',
      barcode: '478001100210',
      name: 'San-Sebastyan Chizkeyk',
      category: 'Pishiriqlar',
      unit: 'porsiya',
      costPrice: 18000,
      salePrice: 44000,
      stock: 4,
      minStock: 6,
      active: true,
      updatedAt: now,
    },
    {
      id: 'prod-honey',
      sku: 'GRO-315',
      barcode: '478001100315',
      name: 'Tog‘ Asali Tabiiy 700g',
      category: 'Oziq-ovqat',
      unit: 'dona',
      costPrice: 55000,
      salePrice: 92000,
      stock: 19,
      minStock: 5,
      active: true,
      updatedAt: now,
    },
  ];

  const sampleShiftId = 'shift-seed-001';
  const shifts: Shift[] = [
    {
      id: sampleShiftId,
      branchId: branchMain.id,
      branchName: branchMain.name,
      cashierId: 'owner-seed',
      cashierName: 'Asosiy Kassa',
      openedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
      openingCash: 500000,
      status: 'open',
      notes: 'Ertalabki smena boshlandi',
    },
  ];

  const sales: SaleReceipt[] = [
    {
      id: 'sale-seed-001',
      receiptNumber: 'RQP-2026-0001',
      branchId: branchMain.id,
      branchName: branchMain.name,
      shiftId: sampleShiftId,
      cashierId: 'owner-seed',
      cashierName: 'Asosiy Kassa',
      customerName: 'Dilshodbek',
      items: [
        {
          productId: 'prod-latte',
          name: 'Muzli Karamel Latte 350ml',
          sku: 'COF-101',
          unit: 'porsiya',
          quantity: 2,
          unitPrice: 34000,
          costPrice: 12500,
          lineTotal: 68000,
        },
        {
          productId: 'prod-croissant',
          name: 'Fransuzcha Sariyog‘li Kruassan',
          sku: 'BAK-204',
          unit: 'dona',
          quantity: 2,
          unitPrice: 26000,
          costPrice: 9000,
          lineTotal: 52000,
        },
      ],
      subtotal: 120000,
      discountPercent: 0,
      discountAmount: 0,
      vatEnabled: false,
      taxAmount: 0,
      total: 120000,
      totalCost: 43000,
      profit: 77000,
      paymentMethod: 'uzcard',
      paymentSplit: { cash: 0, card: 120000, digital: 0 },
      cashReceived: 0,
      changeGiven: 0,
      status: 'completed',
      fiscalCode: 'UZ-OFD-918472',
      createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 'sale-seed-002',
      receiptNumber: 'RQP-2026-0002',
      branchId: branchMain.id,
      branchName: branchMain.name,
      shiftId: sampleShiftId,
      cashierId: 'owner-seed',
      cashierName: 'Asosiy Kassa',
      items: [
        {
          productId: 'prod-olive',
          name: 'Extra Virgin Zaytun Yog‘i 500ml',
          sku: 'GRO-309',
          unit: 'dona',
          quantity: 1,
          unitPrice: 118000,
          costPrice: 78000,
          lineTotal: 118000,
        },
      ],
      subtotal: 118000,
      discountPercent: 0,
      discountAmount: 0,
      vatEnabled: false,
      taxAmount: 0,
      total: 118000,
      totalCost: 78000,
      profit: 40000,
      paymentMethod: 'cash',
      paymentSplit: { cash: 118000, card: 0, digital: 0 },
      cashReceived: 150000,
      changeGiven: 32000,
      status: 'completed',
      fiscalCode: 'UZ-OFD-918473',
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    },
  ];

  return {
    ownerClaimed: false,
    businessName: 'Silk Road Retail & Coffee',
    subscription: {
      planId: 'biznes',
      billingCycle: 'monthly',
      updatedAt: now,
      updatedBy: 'Sistema',
    },
    branches: [branchMain],
    users: [],
    products,
    shifts,
    sales,
    stockMovements: [
      {
        id: 'mov-seed-001',
        productId: 'prod-latte',
        productName: 'Muzli Karamel Latte 350ml',
        type: 'intake',
        quantityDelta: 50,
        previousStock: 0,
        newStock: 50,
        reason: 'Boshlang‘ich ombor kirimi',
        actorName: 'Sistema',
        createdAt: now,
      },
    ],
    auditLogs: [
      {
        id: 'aud-seed-001',
        actorId: 'system',
        actorName: 'Sistema',
        actorRole: 'owner',
        action: 'SYSTEM_INIT',
        target: 'RaqamPOS',
        details: 'Boshlang‘ich ma’lumotlar bazasi ishga tushirildi',
        createdAt: now,
      },
    ],
  };
}

let cachedDb: PosDatabase | null = null;
let writeQueue: Promise<void> = Promise.resolve();

export function loadDatabase(): PosDatabase {
  if (cachedDb) return cachedDb;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    cachedDb = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(cachedDb, null, 2), 'utf8');
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    cachedDb = JSON.parse(raw) as PosDatabase;
    return cachedDb;
  } catch {
    cachedDb = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(cachedDb, null, 2), 'utf8');
    return cachedDb;
  }
}

export async function mutateDatabase<T>(fn: (db: PosDatabase) => T): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = loadDatabase();
    result = fn(db);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tempPath = `${DB_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tempPath, DB_PATH);
  };
  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

export function createId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}
