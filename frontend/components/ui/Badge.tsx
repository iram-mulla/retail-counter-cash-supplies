import React from 'react';
import { StockStatus, EnquiryStatus } from '../../types';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
}) => {
  const variantStyles = {
    primary: 'bg-navy-100 text-navy-900 border-navy-200',
    secondary: 'bg-slate-100 text-slate-800 border-slate-200',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-rose-50 text-rose-800 border-rose-200',
    neutral: 'bg-gray-100 text-gray-700 border-gray-200',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  };

  return (
    <span
      className={`inline-flex items-center font-medium border rounded-full ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
};

export const StockBadge: React.FC<{ status: StockStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  switch (status) {
    case 'in_stock':
      return (
        <Badge variant="success" className={className}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5" />
          In Stock
        </Badge>
      );
    case 'low_stock':
      return (
        <Badge variant="warning" className={className}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mr-1.5" />
          Low Stock
        </Badge>
      );
    case 'made_to_order':
      return (
        <Badge variant="primary" className={className}>
          <span className="w-1.5 h-1.5 rounded-full bg-navy-600 mr-1.5" />
          Made To Order
        </Badge>
      );
    case 'out_of_stock':
      return (
        <Badge variant="danger" className={className}>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mr-1.5" />
          Out of Stock
        </Badge>
      );
    case 'unverified':
      return (
        <Badge variant="neutral" className={className}>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mr-1.5" />
          Availability Unverified
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};

export const EnquiryStatusBadge: React.FC<{ status: EnquiryStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  switch (status) {
    case 'pending':
      return <Badge variant="warning" className={className}>Pending Review</Badge>;
    case 'reviewed':
      return <Badge variant="primary" className={className}>Reviewed</Badge>;
    case 'quoted':
      return <Badge variant="success" className={className}>Quote Issued</Badge>;
    case 'resolved':
      return <Badge variant="secondary" className={className}>Resolved</Badge>;
    case 'cancelled':
      return <Badge variant="danger" className={className}>Cancelled</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};
