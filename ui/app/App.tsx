import { PageLayout } from "@dynatrace/strato-components/layouts";
import React from "react";
import { Route, Routes } from "react-router-dom";
import { Header } from "./components/Header";
import { ScanProvider } from "./hooks/ScanProvider";
import { HelpPage } from "./pages/HelpPage";
import { HomePage } from "./pages/HomePage";
import { InstalledPage } from "./pages/InstalledPage";
import { SourcesPage } from "./pages/SourcesPage";

export const App = () => {
  return (
    <ScanProvider>
      <PageLayout>
        <PageLayout.Header>
          <Header />
        </PageLayout.Header>
        <PageLayout.Content>
          {/* Like the Dynatrace Hub: content is centred and about 92% wide. */}
          <div style={{ width: "92%", margin: "0 auto" }}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/sources" element={<SourcesPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/installed" element={<InstalledPage />} />
            </Routes>
          </div>
        </PageLayout.Content>
      </PageLayout>
    </ScanProvider>
  );
};
