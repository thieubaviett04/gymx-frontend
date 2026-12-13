'use client';

import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import { AiChatWidget } from './ai-chat';

interface LandingLayoutProps {
  children: React.ReactNode;
  hideFooter?: boolean;
}

export function LandingLayout({ children, hideFooter = false }: LandingLayoutProps) {
  return (
    <div
      suppressHydrationWarning
      className="min-h-screen bg-[#090B0A] text-white font-sans selection:bg-[#064343] selection:text-white flex flex-col"
    >
      <Navbar />
      <main className="flex-1">{children}</main>
      {!hideFooter && <Footer />}
      <AiChatWidget />
    </div>
  );
}

export default LandingLayout;
