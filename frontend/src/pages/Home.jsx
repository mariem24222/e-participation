import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

function Home() {
  const { t, language } = useLanguage();

  return (
    <div className="animate-fade-in fade-in-entry">
      <section className="py-5 bg-white border-bottom position-relative overflow-hidden" style={{ minHeight: "60vh", display: "flex", alignItems: "center" }}>
        <div className="position-absolute bg-primary opacity-10 rounded-circle" style={{ width: "400px", height: "400px", top: "-100px", right: language === "ar" ? "unset" : "-100px", left: language === "ar" ? "-100px" : "unset" }}></div>
        <div className="position-absolute bg-secondary opacity-10 rounded-circle" style={{ width: "300px", height: "300px", bottom: "-50px", left: language === "ar" ? "unset" : "-50px", right: language === "ar" ? "-50px" : "unset" }}></div>

        <div className="container position-relative z-index-1">
          <div className="row align-items-center g-5">
            <div className="col-12 col-lg-6 text-center text-lg-start">
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2 rounded-pill fw-semibold mb-3">
                <i className="bi bi-shield-check me-2"></i>{t("heroBadge")}
              </span>
              <h1 className="display-4 fw-extrabold mb-3 leading-tight" style={{ letterSpacing: "-1.5px" }}>
                {t("heroTitle")}
              </h1>
              <p className="lead text-secondary mb-4">
                {t("heroDesc")}
              </p>
              <div className="d-flex flex-column flex-sm-row justify-content-center justify-content-lg-start gap-3">
                <Link to="/projects" className="btn btn-primary btn-lg rounded-pill px-4">
                  <i className="bi bi-compass me-2"></i>{t("discoverProjectsBtn")}
                </Link>
                <Link to="/register" className="btn btn-outline-primary btn-lg rounded-pill px-4">
                  {t("createAccountBtn")}
                </Link>
              </div>


            </div>

            <div className="col-12 col-lg-6 text-center">
              <div className="position-relative d-inline-block">
                <div className="position-absolute bg-primary rounded-4 shadow-lg opacity-10" style={{ inset: "-15px", transform: "rotate(-3deg)" }}></div>
                <div className="bg-white p-4 rounded-4 shadow-lg border border-light" style={{ maxWidth: "480px" }}>
                  <div className="d-flex align-items-center gap-3 mb-4 text-start">
                    <div className="bg-primary text-white rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: "45px", height: "45px" }}>
                      <i className="bi bi-lightbulb-fill"></i>
                    </div>
                    <div>
                      <h6 className="fw-bold mb-0 text-dark">Participation citoyenne</h6>
                      <small className="text-muted">Ecoute, avis et decisions publiques</small>
                    </div>
                  </div>
                  <h5 className="fw-semibold text-dark text-start mb-3">
                    "Une plateforme pour mieux participer a la vie publique"
                  </h5>
                  <p className="text-secondary text-start small mb-4">
                    Les citoyens peuvent consulter les projets publics, voter, commenter et proposer des idees.
                    Les institutions suivent les retours et communiquent plus clairement avec le public.
                  </p>
                  <div className="d-flex justify-content-between align-items-center bg-light p-3 rounded-3">
                    <span className="small fw-semibold text-success"><i className="bi bi-check-circle-fill me-1"></i>Dialogue facilite</span>
                    <span className="small text-muted">Projets dans la page dediee</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-5 bg-light">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-12 col-lg-9 text-center">
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2 rounded-pill fw-semibold mb-3">
                <i className="bi bi-chat-square-heart me-2"></i>{t("homeFeatureTag")}
              </span>
              <h2 className="fw-bold mb-3">{t("homeOverviewTitle")}</h2>
              <p className="lead text-secondary mb-0">
                {t("homeOverviewDesc")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-5 bg-white">
        <div className="container">
          <div className="text-center max-w-xl mx-auto mb-5">
            <h2 className="fw-bold mb-2">{t("ecosystemTitle")}</h2>
            <p className="text-secondary">{t("ecosystemDesc")}</p>
          </div>
          <div className="row g-4">
            <div className="col-12 col-md-4">
              <div className="card h-100 border border-light p-4 text-center">
                <div className="bg-primary-subtle text-primary rounded-circle mx-auto p-3 mb-4 d-flex align-items-center justify-content-center" style={{ width: "60px", height: "60px" }}>
                  <i className="bi bi-person-fill fs-3"></i>
                </div>
                <h5 className="fw-bold text-dark mb-3">{t("citizensTitle")}</h5>
                <p className="text-secondary small mb-0">{t("citizensDesc")}</p>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="card h-100 border border-light p-4 text-center">
                <div className="bg-success-subtle text-success rounded-circle mx-auto p-3 mb-4 d-flex align-items-center justify-content-center" style={{ width: "60px", height: "60px" }}>
                  <i className="bi bi-bank fs-3"></i>
                </div>
                <h5 className="fw-bold text-dark mb-3">{t("institutionsTitle")}</h5>
                <p className="text-secondary small mb-0">{t("institutionsDesc")}</p>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="card h-100 border border-light p-4 text-center">
                <div className="bg-warning-subtle text-warning rounded-circle mx-auto p-3 mb-4 d-flex align-items-center justify-content-center" style={{ width: "60px", height: "60px" }}>
                  <i className="bi bi-shield-lock-fill fs-3"></i>
                </div>
                <h5 className="fw-bold text-dark mb-3">{t("adminsTitle")}</h5>
                <p className="text-secondary small mb-0">{t("adminsDesc")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
