import { Compass, Radar } from 'lucide-react';
import SearchBar from '@/components/ui/SearchBar';
import BackButton from '@/components/ui/BackButton';

export default function FlightNotFound() {
  return (
    <main className="not-found-container">
      <div className="not-found-atmosphere" aria-hidden="true" />
      <div className="horizon-grain" aria-hidden="true" />

      <header className="not-found-header">
        <BackButton href="/" label="Home" />
        <div className="horizon-brand">
          <Compass className="w-4 h-4 text-[#f4c38e]" aria-hidden="true" />
          <span className="horizon-wordmark">SKYTRACK</span>
        </div>
      </header>

      <div className="not-found-content is-wide">
        <div className="not-found-card is-open">
          <div className="radar-icon-wrapper" aria-hidden="true">
            <div className="radar-spin-ring" />
            <div className="radar-center-circle">
              <Radar className="w-7 h-7 text-[#f4c38e]" />
            </div>
          </div>

          <h1 className="status-heading">Signal Lost</h1>

          <p className="status-description">
            The requested flight could not be found.
            <br />
            Please check the code and try again.
          </p>

          <div className="w-full">
            <SearchBar />
          </div>

          <div className="card-footer-area">
            <p className="card-footer-status-code">STATUS: RADAR_CONTACT_LOST</p>
          </div>
        </div>
      </div>
    </main>
  );
}
