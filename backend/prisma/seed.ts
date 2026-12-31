import { db } from '../src/lib/db.ts';
import { hashPassword } from '../src/modules/auth/password.ts';

const accounts = [
  { email: 'admin@stockflow.test', name: 'Admin Demo', role: 'ADMIN' },
  { email: 'manager@stockflow.test', name: 'Manajer Demo', role: 'MANAGER' },
  { email: 'staff@stockflow.test', name: 'Staf Demo', role: 'STAFF' },
] as const;

try {
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 12 || password.length > 128) {
    throw new Error('Isi DEMO_PASSWORD dengan 12 sampai 128 karakter untuk data demo.');
  }
  await db.transaction(async (tx) => {
    const { User, Category, Product, Warehouse, Stock } = tx.orm.public;
    for (const account of accounts) {
      if (!await User.where({ email: account.email }).first()) {
        await User.create({ ...account, passwordHash: await hashPassword(password) });
      }
    }

    const name = 'Alat Tulis Kantor';
    const category = await Category.where({ name }).first() ?? await Category.create({ name });
    const sku = 'KRT-A4';
    const product = await Product.where({ sku }).first() ?? await Product.create({
      sku, name: 'Kertas A4', unit: 'rim', categoryId: category.id,
    });
    for (const [code, name, minimum] of [['UTM', 'Utama', 5], ['CBG', 'Cabang', 2]] as const) {
      const warehouse = await Warehouse.where({ code }).first() ?? await Warehouse.create({ code, name });
      const pair = { productId: product.id, warehouseId: warehouse.id };
      if (!await Stock.where(pair).first()) await Stock.create({ ...pair, minimum });
    }
  });
  console.log('Data demo StockFlow siap.');
} finally {
  await db.close();
}
