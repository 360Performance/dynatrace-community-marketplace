import React, { useState } from "react";
import { Tooltip } from "@dynatrace/strato-components/overlays";
import {
  Link as TextLink,
  TextEllipsis,
} from "@dynatrace/strato-components/typography";
import Spacings from "@dynatrace/strato-design-tokens/spacings";

/** Truncates long text with an ellipsis and shows the full text in a tooltip only when cut off. */
export const EllipsisText = ({ children }: { children: string }) => {
  const [ellipsized, setEllipsized] = useState(false);
  return (
    <Tooltip text={children} disabled={!ellipsized}>
      <TextEllipsis onTextOverflow={setEllipsized} style={{ minWidth: 0 }}>
        {children}
      </TextEllipsis>
    </Tooltip>
  );
};

interface TextCellProps {
  children: string;
  /** Shown before the text, for example an app icon. */
  prefix?: React.ReactNode;
  /** Makes the text an external link. */
  href?: string;
}

/**
 * A DataTable text cell. DataTable only pads and truncates its own default cells, so this applies
 * the same padding and adds the tooltip for text that is cut off.
 */
export const TextCell = ({ children, prefix, href }: TextCellProps) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      width: "100%",
      minWidth: 0,
      boxSizing: "border-box",
      padding: `${Spacings.Size8} ${Spacings.Size12}`,
    }}
  >
    {prefix}
    {href ? (
      <TextLink
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        style={{ minWidth: 0 }}
      >
        <EllipsisText>{children}</EllipsisText>
      </TextLink>
    ) : (
      <EllipsisText>{children}</EllipsisText>
    )}
  </div>
);
