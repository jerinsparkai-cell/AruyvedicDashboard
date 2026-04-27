import { ROLE_PASSWORDS } from "../config";

/**
 * This screen handles role-based login before users enter the app.
 */
function LoginScreen({ onLogin }) {
  const handleSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const username = formData.get("username");
    const role = formData.get("role");
    const password = formData.get("password");

    if (ROLE_PASSWORDS[role] !== password) {
      alert("Invalid password for selected role.");
      return;
    }

    onLogin({ username, role });
  };

  return (
    <div className="login-shell">
      <aside className="login-brand-panel">
        <div className="login-brand-watermark" />
        <div className="login-brand-content">
          <h1 className="login-brand-title">Ayur Minar</h1>
          <div className="login-brand-divider" />
          <p className="login-brand-tagline">Wellness Centre Admin Portal</p>
          <p className="login-brand-quote">Healing rooted in tradition</p>
        </div>
      </aside>

      <main className="login-form-panel">
        <h1 className="login-mobile-title">Ayur Minar</h1>
        <div className="login-card">
          <h2 className="login-card-title">Sign In to Dashboard</h2>
          <p className="login-card-subtext">Enter your credentials to continue</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label className="login-label">Username</label>
              <input
                required
                name="username"
                placeholder="Enter your username"
                className="login-control"
              />
            </div>

            <div className="login-field">
              <label className="login-label">Role</label>
              <div className="login-select-wrap">
                <select required name="role" className="login-control login-select">
                  <option value="">Select role</option>
                  <option>Admin</option>
                  <option>Staff</option>
                  <option>Viewer</option>
                </select>
              </div>
            </div>

            <div className="login-field">
              <label className="login-label">Password</label>
              <input
                required
                name="password"
                type="password"
                placeholder="Enter role password"
                className="login-control"
              />
            </div>

            <button className="login-submit-btn">Sign In</button>
          </form>

          <p className="login-footer-text">
            Ayur Minar Kottakkal Ayurvedic Medical Center
          </p>
        </div>
      </main>
    </div>
  );
}

export default LoginScreen;
