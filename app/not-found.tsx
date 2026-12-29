import Link from 'next/link';
import { Compass, Radar } from 'lucide-react';
import BackButton from '@/components/ui/BackButton';

export default function NotFound() {
  return (
    <main className="not-found-container">
      <div className="not-found-atmosphere" aria-hidden="true" />
      <div className="horizon-grain" aria-hidden="true" />

      <header className="not-found-header">
        <BackButton href="/" label="Back to Base" />
        <div className="horizon-brand">
          <Compass className="w-4 h-4 text-[#f4c38e]" aria-hidden="true" />
          <span className="horizon-wordmark">SKYTRACK</span>
        </div>
      </header>

      <div className="not-found-content">
        <div className="not-found-card">
          <div className="radar-icon-wrapper" aria-hidden="true">
            <div className="radar-spin-ring" />
            <div className="radar-center-circle">
              <Radar className="w-7 h-7 text-[#f4c38e]" />
            </div>
          </div>

          <h1 className="status-heading">Page Not Found</h1>

          <p className="status-description">
            The coordinates you are looking for do not exist.
            <br />
            You seem to be off the radar.
          </p>

          <div className="not-found-actions">
            <Link href="/" className="not-found-primary-btn">
              Return to Base
            </Link>
          </div>

          <div className="card-footer-area">
            <p className="card-footer-status-code">ERROR: 404_LOST_IN_SPACE</p>
          </div>
        </div>
      </div>
    </main>
  );
}
