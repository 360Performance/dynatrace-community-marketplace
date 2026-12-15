import React, { useState } from "react";

const SIZE = 32;

/** The app icon, or blank space of the same size so that names stay aligned. */
export const AppIcon = ({ src }: { src?: string }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span
        style={{ width: SIZE, height: SIZE, flexShrink: 0 }}
        aria-hidden
      />
    );
  }
  return (
    <img
      src={src}
      alt=""
      width={SIZE}
      height={SIZE}
      style={{ flexShrink: 0 }}
      onError={() => setFailed(true)}
    />
  );
};
