import React from "react";
import { Flex } from "@dynatrace/strato-components/layouts";
import Spacings from "@dynatrace/strato-design-tokens/spacings";

interface TableCellProps {
  children: React.ReactNode;
  align?: "left" | "right";
}

/**
 * DataTable only pads its own text cells, not custom ones. This wrapper applies the same
 * padding so custom cells line up with the header and the default cells.
 */
export const TableCell = ({ children, align = "left" }: TableCellProps) => (
  <Flex
    alignItems="center"
    justifyContent={align === "right" ? "flex-end" : "flex-start"}
    gap={8}
    style={{ padding: `${Spacings.Size8} ${Spacings.Size12}` }}
  >
    {children}
  </Flex>
);
