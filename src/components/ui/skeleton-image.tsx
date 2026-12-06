"use client";
import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/**
 * Görsel yüklenene kadar altında shimmer iskelet gösterir. Üst eleman `relative` olmalı, görsel `fill` ile yerleşir.
 * Öncelikli (LCP) görsel saydamlaştırılmaz; diğerleri yüklenince yumuşakça belirir.
 */
export function SkeletonImage({ className = "", priority, onLoad, alt, ...props }: ImageProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded ? <span aria-hidden className="skeleton absolute inset-0 !rounded-none" /> : null}
      <Image
        {...props}
        alt={alt}
        fill
        priority={priority}
        onLoad={(e) => { setLoaded(true); onLoad?.(e); }}
        className={`${className} ${priority ? "" : `transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}`}
      />
    </>
  );
}
