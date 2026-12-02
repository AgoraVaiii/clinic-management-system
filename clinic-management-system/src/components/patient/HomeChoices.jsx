import bookingArt from '../../assets/booking-illustration.png';
import trackingArt from '../../assets/tracking-illustration.png';
import trackIcon from '../../assets/track-button-icon.png';

/** Landing split screen: "For Consultation Request" / "Track Request". Props: onBook, onTrack */
export default function HomeChoices({ onBook, onTrack }) {
  return (
    <section className="home-panel" aria-label="Patient portal options">
      <div className="choice-col">
        <img className="choice-art booking-art" src={bookingArt} alt="" />
        <h3 className="choice-label">Submit a Request</h3>
        <p className="choice-text">Complete your student medical information<br />before visiting the clinic.</p>
        <button type="button" className="choice" onClick={onBook} aria-label="Submit a clinic request">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M7 2v6M17 2v6M3 10h18" />
          </svg>
          <span>Submit Now</span>
        </button>
      </div>
      <div className="choice-col dark">
        <img className="choice-art tracking-art" src={trackingArt} alt="" />
        <h3 className="choice-label">Track Request</h3>
        <p className="choice-text">Check the status of your clinic request<br />using your referral code.</p>
        <button type="button" className="choice light" onClick={onTrack} aria-label="Check appointment status using referral code">
          <img className="choice-icon" src={trackIcon} alt="" />
          <span>Check Status</span>
        </button>
      </div>
    </section>
  );
}
