'use client';

import { usePathname } from 'next/navigation';

export default function SiteFooter() {
  const pathname = usePathname();
  if (pathname === '/' || pathname.startsWith('/flight/')) return null;

  return (
    <footer className="app-footer">
      <p className="footer-text">
        DESIGNED &amp; DEVELOPED BY <span className="footer-name">EBRAR HOSGUL</span>
      </p>
    </footer>
  );
}
