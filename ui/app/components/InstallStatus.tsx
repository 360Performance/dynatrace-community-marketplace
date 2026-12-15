import React from "react";
import {
  MessageContainer,
  ProgressCircle,
} from "@dynatrace/strato-components/content";
import { Flex } from "@dynatrace/strato-components/layouts";
import { Paragraph, Strong } from "@dynatrace/strato-components/typography";
import type { InstallState } from "../hooks/useInstall";

interface InstallStatusProps {
  state: InstallState;
  onDismiss: () => void;
}

export const InstallStatus = ({ state, onDismiss }: InstallStatusProps) => {
  switch (state.phase) {
    case "idle":
      return null;
    case "installing":
      return (
        <Flex alignItems="center" gap={8} role="status">
          <ProgressCircle aria-label="Installing" />
          <Paragraph>{state.message}</Paragraph>
        </Flex>
      );
    case "done":
      return (
        <MessageContainer variant="success" onDismiss={onDismiss}>
          <MessageContainer.Title>Installation complete</MessageContainer.Title>
          <MessageContainer.Description>
            <Strong>{state.appId}</Strong> is installed. Open it from the app
            launcher.
            {state.warnings.map((warning) => (
              <Paragraph key={warning}>Warning: {warning}</Paragraph>
            ))}
          </MessageContainer.Description>
        </MessageContainer>
      );
    case "failed":
      return (
        <MessageContainer variant="critical" onDismiss={onDismiss}>
          <MessageContainer.Title>Installation failed</MessageContainer.Title>
          <MessageContainer.Description>
            {state.message}
          </MessageContainer.Description>
        </MessageContainer>
      );
  }
};
