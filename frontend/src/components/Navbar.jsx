import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { apiService } from "../services/api";
import { useLanguage } from "../context/LanguageContext";

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const { language, setLanguage, t } = useLanguage();

  // Charger l'utilisateur et les notifications
  const loadUser = async () => {
    const data = await apiService.refreshSession();
    setCurrentUser(data);
    
    if (data && data.user) {
      try {
        const notifs = await apiService.getNotifications(data.role, data.user.id);
        const unread = notifs.filter(n => n.lu === "non").length;
        setUnreadCount(unread);
      } catch (err) {
        console.error("Erreur de chargement des notifications dans la navbar", err);
      }
    } else {
      setUnreadCount(0);
    }
  };

  useEffect(() => {
    loadUser();
    
    // Définir un intervalle pour actualiser les notifications en mode mock/démo
    const interval = setInterval(loadUser, 3000);
    return () => clearInterval(interval);
  }, [location.pathname]); // Recharger à chaque changement de page

  const handleLogout = () => {
    apiService.logout();
    navigate("/login");
    window.location.reload(); // Forcer la réinitialisation de l'état global
  };

  const getDashboardPath = () => {
    if (!currentUser) return "/";
    if (currentUser.role === "citoyen") return "/citizen";
    if (currentUser.role === "institution") return "/institution";
    if (currentUser.role === "admin") return "/admin";
    return "/";
  };

  const getRoleText = () => {
    if (!currentUser) return "";
    if (currentUser.role === "citoyen") return t("roleCitizen");
    if (currentUser.role === "institution") return t("roleInstitution");
    if (currentUser.role === "admin") return t("roleAdmin");
    return currentUser.role;
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-custom py-3">
      <div className="container">
        <Link className="navbar-brand fw-bold d-flex align-items-center gap-2" to="/">
          <i className="bi bi-people-fill"></i>
          <span>{t("appName")}</span>
        </Link>
        
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarContent"
          aria-controls="navbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarContent">
          <ul className={`navbar-nav mb-2 mb-lg-0 gap-2 ${language === "ar" ? "ms-auto me-lg-4" : "me-auto ms-lg-4"}`}>
            <li className="nav-item">
              <Link className={`nav-link fw-medium ${location.pathname === "/" ? "active text-primary" : "text-secondary"}`} to="/">
                {t("home")}
              </Link>
            </li>
            <li className="nav-item">
              <Link className={`nav-link fw-medium ${location.pathname === "/projects" ? "active text-primary" : "text-secondary"}`} to="/projects">
                {t("publicProjects")}
              </Link>
            </li>
            {currentUser && (
              <li className="nav-item">
                <Link className={`nav-link fw-medium ${location.pathname === getDashboardPath() ? "active text-primary" : "text-secondary"}`} to={getDashboardPath()}>
                  {currentUser.role === "citoyen" ? t("myCitizenSpace") : currentUser.role === "institution" ? t("myInstitutionSpace") : t("myAdminSpace")}
                </Link>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-3">
            {/* Bouton de bascule de langue */}
            <button
              onClick={() => setLanguage(language === "fr" ? "ar" : "fr")}
              className="btn btn-light rounded-pill px-3 py-1.5 d-flex align-items-center gap-1.5 text-secondary border fw-bold small"
              title={language === "fr" ? t("switchToArabic") : t("switchToFrench")}
            >
              <i className="bi bi-globe fs-6"></i>
              <span>{language === "fr" ? t("languageButtonLabelAr") : t("languageButtonLabelFr")}</span>
            </button>

            {currentUser ? (
              <div className="d-flex align-items-center gap-3">
                {/* Badge de notifications pour citoyen et institution */}
                {currentUser.role !== "admin" && (
                  <Link to={currentUser.role === "citoyen" ? "/citizen?tab=notifications" : "/institution?tab=notifications"} className="position-relative p-2 text-secondary hover-primary">
                    <i className="bi bi-bell-fill fs-5"></i>
                    {unreadCount > 0 && (
                      <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-white" style={{ fontSize: '0.65rem' }}>
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                )}

                <div className="vr text-secondary my-auto" style={{ height: "24px" }}></div>

                <div className="text-end d-none d-md-block">
                  <div className="fw-semibold text-dark leading-tight" style={{ fontSize: '0.9rem' }}>{currentUser.user.nom}</div>
                  <div className="text-uppercase text-primary font-heading fw-bold text-start" style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>
                    {getRoleText()}
                  </div>
                </div>

                <button onClick={handleLogout} className="btn btn-outline-danger btn-sm px-3 rounded-pill">
                  <i className="bi bi-box-arrow-right me-1"></i>{t("logout")}
                </button>
              </div>
            ) : (
              <div className="d-flex gap-2">
                <Link className="btn btn-link text-decoration-none text-secondary fw-semibold" to="/login">
                  {t("login")}
                </Link>
                <Link className="btn btn-primary px-4 rounded-pill" to="/register">
                  {t("register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;