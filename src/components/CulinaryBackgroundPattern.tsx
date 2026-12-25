import React from "react";
import {
  ChefHat,
  Utensils,
  UtensilsCrossed,
  Flame,
  Coffee,
  Apple,
  Carrot,
  Egg,
  Fish,
  Cookie,
  Croissant,
  Pizza,
  Soup,
  Salad,
  Wheat,
  Leaf,
} from "lucide-react";

const ICONS = [
  ChefHat,
  Utensils,
  Soup,
  Flame,
  Carrot,
  Apple,
  Egg,
  Fish,
  Croissant,
  Salad,
  Coffee,
  UtensilsCrossed,
  Cookie,
  Pizza,
  Wheat,
  Leaf,
];

const PATTERN_ITEMS = Array.from({ length: 36 }, (_, index) => {
  const row = Math.floor(index / 6);
  const col = index % 6;
  const Icon = ICONS[(index * 5 + row * 3) % ICONS.length];
  const top = 4 + row * 16 + ((col % 2) * 5);
  const left = 4 + col * 16 + ((row % 2) * 5);
  const rotate = ((index * 37) % 50) - 25;
  const size = 20 + ((index * 7) % 12);
  const isBrand = index % 3 === 0;

  return {
    id: index,
    Icon,
    top: `${top}%`,
    left: `${left}%`,
    rotate,
    size,
    isBrand,
  };
});

export function CulinaryBackgroundPattern() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      style={{ zIndex: 0 }}
    >
      {PATTERN_ITEMS.map(({ id, Icon, top, left, rotate, size, isBrand }) => (
        <div
          key={id}
          className="absolute"
          style={{
            top,
            left,
            transform: `rotate(${rotate}deg)`,
            opacity: isBrand ? 0.08 : 0.055,
            color: isBrand ? "var(--color-brand)" : "var(--color-accent)",
          }}
        >
          <Icon style={{ width: `${size}px`, height: `${size}px` }} strokeWidth={1.6} />
        </div>
      ))}
    </div>
  );
}
