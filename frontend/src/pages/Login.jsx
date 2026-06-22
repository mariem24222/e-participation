import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiService } from "../services/api";
import { useLanguage } from "../context/LanguageContext";

const roleRoutes = {
  citoyen: "/citizen",
  institution: "/institution",
  admin: "/admin",
};

function Login() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError(t("errorFillFields"));
      return;
    }

    setError("");
    setLoading(true);

    try {
      const data = await apiService.login(email, password);
      navigate(roleRoutes[data.role] || "/", { replace: true });
      window.location.reload();
    } catch (err) {
      setError(err.message || t("loginError"));
    } finally {
      setLoading(false);
    }
  };

  const fillAdminCredentials = () => {
    setError("");
    setEmail("admin@participation.gouv.fr");
    setPassword("admin123");
  };

  const isRtl = language === "ar";

  return (
    <div className="container py-5 d-flex justify-content-center align-items-center animate-fade-in fade-in-entry position-relative overflow-hidden" style={{ minHeight: "80vh" }}>
      <div className="position-absolute bg-primary opacity-10 rounded-circle" style={{ width: "400px", height: "400px", top: "-100px", right: isRtl ? "unset" : "-100px", left: isRtl ? "-100px" : "unset", zIndex: 0 }}></div>
      <div className="position-absolute bg-secondary opacity-10 rounded-circle" style={{ width: "300px", height: "300px", bottom: "-50px", left: isRtl ? "unset" : "-50px", right: isRtl ? "-50px" : "unset", zIndex: 0 }}></div>
      <div className="col-12 col-md-8 col-lg-5 position-relative" style={{ zIndex: 1 }}>
        <div className="card card-premium p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="bg-primary text-white rounded-circle p-3 d-inline-flex align-items-center justify-content-center mb-3" style={{ width: "56px", height: "56px" }}>
              <i className="bi bi-shield-lock-fill fs-3"></i>
            </div>
            <h3 className="fw-bold mb-1">{t("loginTitle")}</h3>
            <p className="text-muted small">{t("accessSpace")}</p>
          </div>

          {error && (
            <div className="alert alert-danger d-flex align-items-center gap-2 py-2.5 rounded-3 mb-4 small">
              <i className="bi bi-exclamation-triangle-fill"></i>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="mb-3">
              <label className="form-label small fw-semibold text-dark">{t("emailLabel")}</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-envelope"></i>
                </span>
                <input
                  type="email"
                  className="form-control border-start-0 bg-light"
                  placeholder={t("emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <div className="d-flex justify-content-between mb-1">
                <label className="form-label small fw-semibold text-dark mb-0">{t("passwordLabel")}</label>
              </div>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-lock"></i>
                </span>
                <input
                  type="password"
                  className="form-control border-start-0 bg-light"
                  placeholder={t("passwordPlaceholder")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-100 py-2.5 rounded-pill mb-3" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  {t("loggingIn")}
                </>
              ) : (
                t("loginBtn")
              )}
            </button>
          </form>

          <p className="text-center small text-secondary mb-4">
            {t("noAccount")} <Link to="/register" className="text-primary fw-semibold">{t("createAccountLink")}</Link>
          </p>

          <div className="border-top pt-4">
            <h6 className="text-center text-dark fw-bold mb-3 small" style={{ letterSpacing: "0.5px" }}>
              {t("frontendOnlyAccessTitle")}
            </h6>
            <div className="d-grid gap-2">
              <button
                type="button"
                onClick={fillAdminCredentials}
                className="btn btn-outline-secondary btn-sm rounded-pill py-2"
              >
                <i className="bi bi-shield-lock me-1"></i>
                {t("fillAdminAccount")}
              </button>
            </div>
            <p className="text-center text-muted small mt-2 mb-0" style={{ fontSize: "0.75rem" }}>
              {t("frontendOnlyAccessDesc")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
