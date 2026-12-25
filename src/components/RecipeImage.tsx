"use client";

import React, { useEffect, useState } from "react";

const FALLBACK_FOOD_IMAGE =
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&auto=format&fit=crop&q=80";

interface RecipeImageProps {
  title: string;
  alt?: string;
  className?: string;
}

export const RecipeImage: React.FC<RecipeImageProps> = ({
  title,
  alt,
  className = "w-full h-full object-cover",
}) => {
  const [src, setSrc] = useState<string>(FALLBACK_FOOD_IMAGE);

  useEffect(() => {
    let active = true;
    if (!title) return;

    fetch(`/api/recipe-image?q=${encodeURIComponent(title)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { imageUrl?: string } | null) => {
        if (active && data?.imageUrl) {
          setSrc(data.imageUrl);
        }
      })
      .catch(() => {
        // Keep fallback image
      });

    return () => {
      active = false;
    };
  }, [title]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt || title}
      className={className}
      loading="lazy"
      onError={() => setSrc(FALLBACK_FOOD_IMAGE)}
    />
  );
};
