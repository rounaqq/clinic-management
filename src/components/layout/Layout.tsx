import type { ReactNode } from 'react';
import { SeoHead } from '../SeoHead';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fb]">
      <SeoHead />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
