import React from "react";
import { Link, useLocation } from "react-router-dom";
import { AppHeader } from "@dynatrace/strato-components/layouts";

const NAVIGATION = [
  { path: "/sources", label: "Sources" },
  { path: "/installed", label: "Manage" },
  { path: "/help", label: "Help" },
];

export const Header = () => {
  const { pathname } = useLocation();
  return (
    <AppHeader>
      <AppHeader.Navigation>
        <AppHeader.Logo as={Link} to="/" />
        {NAVIGATION.map(({ path, label }) => (
          <AppHeader.NavigationItem
            key={path}
            as={Link}
            to={path}
            isSelected={pathname === path || pathname.startsWith(`${path}/`)}
          >
            {label}
          </AppHeader.NavigationItem>
        ))}
      </AppHeader.Navigation>
    </AppHeader>
  );
};
