import bookingArt from '../../assets/booking-illustration.png';
import trackingArt from '../../assets/tracking-illustration.png';
import trackIcon from '../../assets/track-button-icon.png';

/** Patient landing page: submit a request or track an existing request. */
export default function HomeChoices({ onBook, onTrack }) {
  return (
    <main className="home-panel">
      <header className="home-intro">
        <h1>Get ready for your clinic visit</h1>
        <p>Send your medical information ahead of time, then follow your request with your referral code. No waiting in line to fill out forms.</p>
      </header>

      <section className="home-cards" aria-label="Clinic request actions">
        <article className="home-card">
          <div className="home-icon" aria-hidden="true">
            <img src={bookingArt} alt="" />
          </div>
          <h2>Submit a request</h2>
          <p>Complete your student medical information before visiting the clinic. Takes about 5 minutes.</p>
          <button type="button" className="home-action" onClick={onBook} aria-label="Submit a clinic request">
            <span>Submit now</span>
            <span className="home-arrow" aria-hidden="true">→</span>
          </button>
        </article>

        <article className="home-card home-card-dark">
          <div className="home-icon" aria-hidden="true">
            <img src={trackingArt} alt="" />
          </div>
          <h2>Track your request</h2>
          <p>Check the status of your clinic request using your referral code.</p>
          <button type="button" className="home-action home-action-light" onClick={onTrack} aria-label="Check appointment status using referral code">
            <img src={trackIcon} alt="" />
            <span>Check status</span>
          </button>
        </article>
      </section>

      <section className="home-steps" aria-label="How it works">
        <div className="home-step">
          <span className="home-step-number">1</span>
          <div><strong>Submit your info</strong><span>Fill in your medical details online.</span></div>
        </div>
        <div className="home-step">
          <span className="home-step-number">2</span>
          <div><strong>Get a referral code</strong><span>Keep it handy to follow your request.</span></div>
        </div>
        <div className="home-step">
          <span className="home-step-number">3</span>
          <div><strong>Visit the clinic</strong><span>Tell your ID No. and get seen faster.</span></div>
        </div>
      </section>
    </main>
  );
}
