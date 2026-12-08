import { useState } from 'react';
import eyeOpenIcon from '../../assets/eye-open.png';
import eyeClosedIcon from '../../assets/eye-closed.png';

/**
 * Password input with an eye button that shows or hides the typed password.
 * Accepts the same props as <input>; `type` is controlled here.
 */
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  const label = visible ? 'Hide password' : 'Show password';

  return (
    <span className="password-field">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={label}
        aria-pressed={visible}
        title={label}
      >
        <img src={visible ? eyeClosedIcon : eyeOpenIcon} alt="" aria-hidden="true" />
      </button>
    </span>
  );
}
