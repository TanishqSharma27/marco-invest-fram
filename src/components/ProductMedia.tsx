"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

function getSafeImageUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function ProductMedia({
  imageUrl,
  alt,
  icon,
  aiModel,
  creditsBonus,
  badgeText,
  badgeClassName = "p-quota",
}: {
  imageUrl?: string | null;
  alt: string;
  icon: string;
  aiModel: string;
  creditsBonus: number;
  badgeText: string;
  badgeClassName?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeUrl = getSafeImageUrl(imageUrl);
  const showImage = Boolean(safeUrl && failedUrl !== safeUrl);

  return (
    <div className="p-media">
      <span className={badgeClassName}>{badgeText}</span>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeUrl!}
          alt={alt}
          className="p-media-img"
          loading="lazy"
          onError={() => setFailedUrl(safeUrl)}
        />
      ) : (
        <>
          <div className="p-media-ai-icon">
            <Icon name={icon || "cpu"} size={24} />
          </div>
          <div className="p-media-model-txt">{aiModel || "GPT-4o"}</div>
          <div className="p-media-credits">
            +{Number(creditsBonus || 0).toLocaleString("en-IN")} Credits
          </div>
        </>
      )}
    </div>
  );
}
