import React from "react";
import { Flex } from "@dynatrace/strato-components/layouts";
import { Tooltip } from "@dynatrace/strato-components/overlays";
import Colors from "@dynatrace/strato-design-tokens/colors";

const MAX_RATING = 5;
// GitHub stars needed for 1 to 5 rating stars. The scale is roughly logarithmic, because
// the first stars say much more about an app than the hundredth.
const THRESHOLDS = [1, 3, 10, 25, 100];

export function ratingFor(stars: number): number {
  return THRESHOLDS.filter((threshold) => stars >= threshold).length;
}

const STAR_PATH =
  "M12 2.5l2.94 6.1 6.56.9-4.8 4.62 1.2 6.58L12 17.5l-5.9 3.2 1.2-6.58-4.8-4.62 6.56-.9z";

const Star = ({ filled }: { filled: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d={STAR_PATH}
      fill={filled ? Colors.Charts.Status.Warning.Default : "none"}
      stroke={
        filled
          ? Colors.Charts.Status.Warning.Default
          : Colors.Border.Neutral.Default
      }
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

/** Five stars filled by the number of GitHub stars; the exact count and the downloads are in the tooltip. */
export const StarRating = ({
  stars,
  downloads,
}: {
  stars: number;
  downloads: number;
}) => {
  const rating = ratingFor(stars);
  const label = `${stars} ${stars === 1 ? "star" : "stars"} on GitHub · ${downloads} ${downloads === 1 ? "download" : "downloads"} of all releases`;
  return (
    <Tooltip text={label}>
      <Flex gap={2} role="img" aria-label={label}>
        {Array.from({ length: MAX_RATING }, (_, i) => (
          <Star key={i} filled={i < rating} />
        ))}
      </Flex>
    </Tooltip>
  );
};
