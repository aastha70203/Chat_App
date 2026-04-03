import React, { useState } from 'react';

export default function AuthPage({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobDay, setDobDay] = useState('');
  const [dobYear, setDobYear] = useState('');
  const [isPromo, setIsPromo] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin
      ? { username, password }
      : {
          email,
          displayName,
          username,
          password,
          dob: `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}`,
          receivePromos: isPromo
        };

    try {
      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-left">
          <div className="auth-logo">
            <strong>Hoot</strong>
          </div>
          <h1>{isLogin ? 'Welcome back!' : 'Create your account'}</h1>
          <p className="auth-subtitle">{isLogin ? "We're so excited to see you again!" : 'Join the community now'}</p>

          {error && <p className="auth-error">{error}</p>}

          <form onSubmit={handleSubmit} className="auth-form">
            {!isLogin && (
              <>
                <label>
                  Email *
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>

                <label>
                  Display Name
                  <input
                    type="text"
                    placeholder="Your display name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </label>
              </>
            )}

            <label>
              Username *
              <input
                type="text"
                placeholder="Pick a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </label>

            <label>
              Password *
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>

            {!isLogin && (
              <div className="dob-row">
                <label>
                  Date of Birth *
                  <div className="dob-inputs">
                    <select value={dobMonth} onChange={(e) => setDobMonth(e.target.value)} required>
                      <option value="">Month</option>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
                        const padded = String(m).padStart(2, '0');
                        return <option key={padded} value={padded}>{m}</option>;
                      })}
                    </select>
                    <select value={dobDay} onChange={(e) => setDobDay(e.target.value)} required>
                      <option value="">Day</option>
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
                        const padded = String(d).padStart(2, '0');
                        return <option key={padded} value={padded}>{d}</option>;
                      })}
                    </select>
                    <select value={dobYear} onChange={(e) => setDobYear(e.target.value)} required>
                      <option value="">Year</option>
                      {Array.from({ length: 80 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="promo-checkbox">
                  <input type="checkbox" checked={isPromo} onChange={(e) => setIsPromo(e.target.checked)} />
                  (Optional) It's okay to send me emails with Hoot updates, tips, and special offers.
                </label>

                <p className="terms-note">
                  By clicking "Create Account," you agree to Hoot's <a href="#">Terms of Service</a> and have read the <a href="#">Privacy Policy</a>.
                </p>
              </div>
            )}

            <button className="auth-submit" type="submit">
              {isLogin ? 'Log In' : 'Create Account'}
            </button>
          </form>

          <button className="auth-cta" onClick={() => setIsLogin(!isLogin)} type="button">
            {isLogin ? 'Need an account? Register' : 'Already have an account? Log In'}
          </button>
        </div>

        <div className="auth-right">
            <div className="auth-qr-card">
              <h2>Join Hoot</h2>
              <p>Everthing in one place, just like your own server.</p>
              <button className="auth-link" type="button">Need help?</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
