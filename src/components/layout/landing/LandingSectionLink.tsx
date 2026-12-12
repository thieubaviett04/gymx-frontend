'use client';

import React from 'react';
import { Link, usePathname } from '@/i18n/routing';

interface LandingSectionLinkProps {
  sectionId: string;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}

export default function LandingSectionLink({
  sectionId,
  className,
  onClick,
  children,
}: LandingSectionLinkProps) {
  const pathname = usePathname();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.();
    if (pathname === '/') {
      const targetElement = document.getElementById(sectionId);
      if (targetElement) {
        event.preventDefault();
        targetElement.scrollIntoView({ behavior: 'smooth' });
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname);
        }
      }
    }
  };

  return (
    <Link href={`/#${sectionId}`} onClick={handleClick} className={className}>
      {children}
    </Link>
  );
}
