import { BookOpen, CircleDashed, Package, PenLine, Shield, type LucideIcon } from 'lucide-react';
import type { Category, ProductDataOrigin } from '../../types';

const CATEGORY_ARTWORK: Record<string, LucideIcon> = {
  'counterfeit-detector-pens': PenLine,
  'money-counting-bands': CircleDashed,
  'duplicate-slip-books': BookOpen,
  'tamper-evident-deposit-bags': Shield,
};

export function ProductArtwork({
  category,
  dataOrigin,
  className = '',
}: {
  category: Category | string;
  dataOrigin?: ProductDataOrigin;
  className?: string;
}) {
  const categorySlug = typeof category === 'object' ? category.slug : category;
  const Icon = CATEGORY_ARTWORK[categorySlug] || Package;
  const isDemo = dataOrigin === 'demo';

  return (
    <div
      role="img"
      aria-label={isDemo ? 'Mock product illustration, not a product photograph' : 'Product image pending'}
      className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-50 to-sky-100 text-navy-800 ${className}`}
    >
      <Icon aria-hidden="true" className="h-12 w-12 stroke-[1.4]" />
      <span className="rounded-full border border-sky-200 bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-900">
        {isDemo ? 'Demo illustration' : 'Image pending'}
      </span>
      <span className="text-[10px] text-slate-600">Not a product photograph</span>
    </div>
  );
}
