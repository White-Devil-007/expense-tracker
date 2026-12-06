import React from 'react';
import {
  Car,
  Film,
  HeartPulse,
  Layers,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';
import type { CategoryIconName } from '@/src/types/finance';

const ICON_MAP: Record<CategoryIconName, LucideIcon> = {
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  receipt: Receipt,
  'shopping-cart': ShoppingCart,
  'heart-pulse': HeartPulse,
  film: Film,
  layers: Layers,
};

interface CategoryIconProps {
  name: CategoryIconName;
  size?: number;
  color: string;
}

export function CategoryIcon({ name, size = 16, color }: CategoryIconProps) {
  const IconComponent = ICON_MAP[name] ?? Layers;
  return <IconComponent size={size} color={color} strokeWidth={2} />;
}
