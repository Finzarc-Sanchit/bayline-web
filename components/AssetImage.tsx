"use client";

import { useState } from "react";

export function AssetImage({ src, alt, hero = false }: {
  src?: string; alt: string; hero?: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) {
    return <span className="missing-image" role="img" aria-label={alt + " unavailable"}>
      Image unavailable
    </span>;
  }
  // eslint-disable-next-line @next/next/no-img-element -- Precompressed local URL shared with preload and decode checks.
  return <img src={src} alt={alt} loading={hero ? "eager" : "lazy"}
    fetchPriority={hero ? "high" : "auto"} width={hero ? 1672 : 832} height={hero ? 941 : 466}
    ref={image => {
      // The server-rendered image may have failed before hydration.
      if (image?.complete && image.naturalWidth === 0) setFailed(src);
    }}
    onError={() => setFailed(src)} />;
}

