import type { ComponentType } from 'react';
import { MissingPage } from './MissingPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { ReportPage } from '../features/dashboard/ReportPage';
import { NotificationsPage } from '../features/dashboard/NotificationsPage';
import { SettingsPage } from '../features/dashboard/SettingsPage';
import { TasksPage } from '../features/dashboard/TasksPage';
import { ProductsPage } from '../features/catalog/ProductsPage';
import { ProductFormPage } from '../features/catalog/ProductFormPage';
import { ProductDetailPage } from '../features/catalog/ProductDetailPage';
import { CategoriesPage } from '../features/catalog/CategoriesPage';
import { VendorsPage } from '../features/catalog/VendorsPage';
import { ClientsPage } from '../features/catalog/ClientsPage';
import { WarehousesPage } from '../features/warehouses/WarehousesPage';
import { ZonesPage } from '../features/warehouses/ZonesPage';
import { BinsPage } from '../features/warehouses/BinsPage';
import { StockPage } from '../features/inventory/StockPage';
import { BatchesPage } from '../features/inventory/BatchesPage';
import { LedgerPage } from '../features/history/LedgerPage';
import { ReceiptPage } from '../features/history/ReceiptPage';
import { TransferPage } from '../features/transactions/TransferPage';
import { MovedPage } from '../features/history/MovedPage';
import { StockCountPage } from '../features/transactions/StockCountPage';
import { AdjustmentPage } from '../features/transactions/AdjustmentPage';
import { IncomingPage } from '../features/transactions/IncomingPage';
import { OutgoingPage } from '../features/transactions/OutgoingPage';
import { DamagePage } from '../features/transactions/DamagePage';
import { PurchaseOrdersPage } from '../features/orders/PurchaseOrdersPage';
import { NewPurchaseOrderPage } from '../features/orders/NewPurchaseOrderPage';
import { ReceivePage } from '../features/orders/ReceivePage';
import { QualityCheckPage } from '../features/orders/QualityCheckPage';
import { PutAwayPage } from '../features/orders/PutAwayPage';
import { ReceivedPage } from '../features/history/ReceivedPage';
import { SalesOrdersPage } from '../features/orders/SalesOrdersPage';
import { NewSalesOrderPage } from '../features/orders/NewSalesOrderPage';
import { PickPage } from '../features/orders/PickPage';
import { PackPage } from '../features/orders/PackPage';
import { ShipPage } from '../features/orders/ShipPage';
import { SentPage } from '../features/history/SentPage';
import { ReturnsPage } from '../features/returns/ReturnsPage';
import { CustomerReturnPage } from '../features/returns/CustomerReturnPage';
import { VendorReturnPage } from '../features/returns/VendorReturnPage';
import { UsersPage } from '../features/users/UsersPage';
import { RolesPage } from '../features/users/RolesPage';
import { ApprovalsPage } from '../features/users/ApprovalsPage';
import { ReviewAdjustmentPage } from '../features/users/ReviewAdjustmentPage';
import { ApprovedPage } from '../features/history/ApprovedPage';
import { AuditPage } from '../features/audit/AuditPage';
import { MobileTasksPage } from '../features/scanner/MobileTasksPage';
import { ScanLocationPage } from '../features/scanner/ScanLocationPage';
import { WrongLocationPage } from '../features/scanner/WrongLocationPage';
import { ScanProductPage } from '../features/scanner/ScanProductPage';
import { ConfirmQuantityPage } from '../features/scanner/ConfirmQuantityPage';
import { PickingDonePage } from '../features/scanner/PickingDonePage';

const routes: Record<string, ComponentType> = {
  dash: DashboardPage,
  report: ReportPage,
  notif: NotificationsPage,
  settings: SettingsPage,
  tasks: TasksPage,
  products: ProductsPage,
  edit: ProductFormPage,
  detail: ProductDetailPage,
  cats: CategoriesPage,
  vendors: VendorsPage,
  clients: ClientsPage,
  wh: WarehousesPage,
  zones: ZonesPage,
  bins: BinsPage,
  stock: StockPage,
  batch: BatchesPage,
  ledger: LedgerPage,
  receipt: ReceiptPage,
  transfer: TransferPage,
  moved: MovedPage,
  count: StockCountPage,
  adjust: AdjustmentPage,
  incoming: IncomingPage,
  outgoing: OutgoingPage,
  damage: DamagePage,
  po: PurchaseOrdersPage,
  newpo: NewPurchaseOrderPage,
  receive: ReceivePage,
  qc: QualityCheckPage,
  put: PutAwayPage,
  received: ReceivedPage,
  so: SalesOrdersPage,
  newso: NewSalesOrderPage,
  pick: PickPage,
  pack: PackPage,
  ship: ShipPage,
  sent: SentPage,
  returns: ReturnsPage,
  retin: CustomerReturnPage,
  retout: VendorReturnPage,
  users: UsersPage,
  roles: RolesPage,
  approval: ApprovalsPage,
  review: ReviewAdjustmentPage,
  approved: ApprovedPage,
  audit: AuditPage,
  mobile: MobileTasksPage,
  scan: ScanLocationPage,
  wrong: WrongLocationPage,
  barcode: ScanProductPage,
  qty: ConfirmQuantityPage,
  done: PickingDonePage,
};

export function resolvePage(page: string) {
  return Object.hasOwn(routes, page) ? routes[page] : MissingPage;
}
