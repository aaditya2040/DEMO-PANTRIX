import React from 'react';
import type {
  DishAvailability,
  POStatus,
  PrepStatus,
  StockStatus,
  TransactionType,
} from '../../types/pantrix';

const STOCK_STATUS_STYLES: Record<StockStatus, { label: string; classes: string; dot: string }> = {
  IN_STOCK: {
    label: 'In Stock',
    classes: 'bg-[#EAF7F0] text-[#287D50] border-[#BCE5CE]',
    dot: 'bg-[#38A169]',
  },
  LOW_STOCK: {
    label: 'Low Stock',
    classes: 'bg-[#FEF5E6] text-[#B87718] border-[#F6D8A8]',
    dot: 'bg-[#E8A33A]',
  },
  CRITICAL_STOCK: {
    label: 'Critical Stock',
    classes: 'bg-[#FDECEC] text-[#C43C3C] border-[#F5BDBD]',
    dot: 'bg-[#E05252]',
  },
  EXPIRING_SOON: {
    label: 'Expiring Soon',
    classes: 'bg-[#FFF3E0] text-[#C8641E] border-[#FAD29B]',
    dot: 'bg-[#FF8A3D]',
  },
  EXPIRED: {
    label: 'Expired',
    classes: 'bg-[#FDECEC] text-[#C43C3C] border-[#F5BDBD]',
    dot: 'bg-[#E05252]',
  },
  SPOILED: {
    label: 'Spoiled',
    classes: 'bg-[#F7ECF0] text-[#9E345A] border-[#E7C2CF]',
    dot: 'bg-[#B83B66]',
  },
};

export const StockStatusBadge: React.FC<{ status: StockStatus }> = ({ status }) => {
  const cfg = STOCK_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

const PO_STYLES: Record<POStatus, { label: string; classes: string }> = {
  PENDING: { label: 'Pending', classes: 'bg-[#FEF5E6] text-[#B87718] border-[#F6D8A8]' },
  APPROVED: { label: 'Approved', classes: 'bg-[#FFF3E0] text-[#D1641A] border-[#FAD29B]' },
  RECEIVED: { label: 'Received', classes: 'bg-[#EAF7F0] text-[#287D50] border-[#BCE5CE]' },
  CANCELLED: { label: 'Cancelled', classes: 'bg-[#F4F1ED] text-[#6B6560] border-[#E0D8CE]' },
};

export const POStatusBadge: React.FC<{ status: POStatus }> = ({ status }) => {
  const cfg = PO_STYLES[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
};

const DISH_STYLES: Record<DishAvailability, { label: string; classes: string }> = {
  AVAILABLE: { label: 'Available', classes: 'bg-[#EAF7F0] text-[#287D50] border-[#BCE5CE]' },
  PARTIALLY_AVAILABLE: {
    label: 'Partially Available',
    classes: 'bg-[#FEF5E6] text-[#B87718] border-[#F6D8A8]',
  },
  INSUFFICIENT_STOCK: {
    label: 'Insufficient Stock',
    classes: 'bg-[#FDECEC] text-[#C43C3C] border-[#F5BDBD]',
  },
};

export const DishAvailabilityBadge: React.FC<{ status: DishAvailability }> = ({ status }) => {
  const cfg = DISH_STYLES[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
};

const PREP_STYLES: Record<PrepStatus, { label: string; classes: string }> = {
  PLANNED: { label: 'Planned', classes: 'bg-[#FFF7E6] text-[#9A6B16] border-[#F3DDA2]' },
  IN_PREP: { label: 'In Prep', classes: 'bg-[#FFF0E5] text-[#D1641A] border-[#F8C9A4]' },
  COMPLETED: { label: 'Completed', classes: 'bg-[#EAF7F0] text-[#287D50] border-[#BCE5CE]' },
};

export const PrepStatusBadge: React.FC<{ status: PrepStatus }> = ({ status }) => {
  const cfg = PREP_STYLES[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
};

const TX_STYLES: Record<TransactionType, { label: string; classes: string }> = {
  STOCK_IN: { label: 'Stock In', classes: 'bg-[#EAF7F0] text-[#287D50]' },
  STOCK_OUT: { label: 'Stock Out', classes: 'bg-[#FFF0E5] text-[#D1641A]' },
  ADJUSTMENT: { label: 'Adjustment', classes: 'bg-[#FEF5E6] text-[#B87718]' },
  WASTAGE: { label: 'Wastage', classes: 'bg-[#FDECEC] text-[#C43C3C]' },
};

export const TransactionBadge: React.FC<{ type: TransactionType }> = ({ type }) => {
  const cfg = TX_STYLES[type];
  return (
    <span className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
};
