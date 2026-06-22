import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiService } from "../services/api";
import { useLanguage } from "../context/LanguageContext";

function Register() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!nom || !email || !password) {
      setError(t("errorFillFields"));
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await apiService.registerCitizen(nom, email, password);
      setSuccess(t("successCitizenRegistered"));
      setNom("");
      setEmail("");
      setPassword("");

      setTimeout(() => {
        navigate("/login");
      }, 1600);
    } catch (err) {
      setError(err.message || t("registerError"));
    } finally {
      setLoading(false);
    }
  };

  const isRtl = language === "ar";

  return (
    <div className="container py-5 d-flex justify-content-center align-items-center animate-fade-in fade-in-entry position-relative overflow-hidden" style={{ minHeight: "85vh" }}>
      <div className="position-absolute bg-primary opacity-10 rounded-circle" style={{ width: "400px", height: "400px", top: "-100px", right: isRtl ? "unset" : "-100px", left: isRtl ? "-100px" : "unset", zIndex: 0 }}></div>
      <div className="position-absolute bg-secondary opacity-10 rounded-circle" style={{ width: "300px", height: "300px", bottom: "-50px", left: isRtl ? "unset" : "-50px", right: isRtl ? "-50px" : "unset", zIndex: 0 }}></div>
      <div className="col-12 col-md-8 col-lg-6 position-relative" style={{ zIndex: 1 }}>
        <div className="card card-premium p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="bg-primary text-white rounded-circle p-3 d-inline-flex align-items-center justify-content-center mb-3" style={{ width: "56px", height: "56px" }}>
              <i className="bi bi-person-plus-fill fs-3"></i>
            </div>
            <h3 className="fw-bold mb-1">{t("registerTitle")}</h3>
            <p className="text-muted small mb-2">{t("registerDesc")}</p>
            <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
              <i className="bi bi-person-check me-1"></i>
              {t("autoCitizenBadge")}
            </span>
          </div>

          {error && (
            <div className="alert alert-danger d-flex align-items-center gap-2 py-2.5 rounded-3 mb-4 small">
              <i className="bi bi-exclamation-triangle-fill"></i>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="alert alert-success d-flex align-items-center gap-2 py-2.5 rounded-3 mb-4 small">
              <i className="bi bi-check-circle-fill"></i>
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleRegister}>
            <div className="mb-3">
              <label className="form-label small fw-semibold text-dark">
                {t("fullNameLabel")}
              </label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-person"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 bg-light"
                  placeholder={t("fullNamePlaceholder")}
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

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
              <label className="form-label small fw-semibold text-dark">{t("passwordLabel")}</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-lock"></i>
                </span>
                <input
                  type="password"
                  className="form-control border-start-0 bg-light"
                  placeholder={t("passwordLengthPlaceholder")}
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
                  {t("registering")}
                </>
              ) : (
                t("registerBtn")
              )}
            </button>
          </form>

          <p className="text-center small text-secondary mb-0">
            {t("alreadyHaveAccount")} <Link to="/login" className="text-primary fw-semibold">{t("loginLink")}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
