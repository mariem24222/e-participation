import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="footer-custom mt-auto">
      <div className="container py-4">
        <div className="row g-4">
          <div className="col-12 col-md-6 text-center text-md-start">
            <h5 className="fw-bold mb-3 d-flex align-items-center justify-content-center justify-content-md-start gap-2">
              <i className="bi bi-people-fill text-primary"></i>
              <span>{t("appName")}</span>
            </h5>
            <p className="small text-muted mb-0">
              {t("footerDesc")}
            </p>
          </div>
          <div className="col-12 col-md-3 text-center">
            <h6 className="fw-semibold text-white mb-3">{t("navigation")}</h6>
            <ul className="list-unstyled mb-0 d-flex flex-column gap-2 small">
              <li><Link to="/">{t("home")}</Link></li>
              <li><Link to="/projects">{t("publicProjects")}</Link></li>

            </ul>
          </div>
          <div className="col-12 col-md-3 text-center text-md-end">
            <h6 className="fw-semibold text-white mb-3">{t("partnersContact")}</h6>
            <p className="small text-muted mb-1">{t("partnersDesc")}</p>
            <p className="small text-muted mb-0">support@civicvoice.gouv.fr</p>
          </div>
        </div>
        <hr className="my-4 border-secondary opacity-25" />
        <div className="row">
          <div className="col text-center text-muted small">
            <p className="mb-0">
              © {new Date().getFullYear()} {t("appName")}. {t("allRightsReserved")}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;