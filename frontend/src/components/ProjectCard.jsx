import { useMemo } from "react";
import { useLanguage } from "../context/LanguageContext";

function ProjectCard({ project, votes = [], evaluations = [], onViewDetails }) {
  const { t } = useLanguage();

  const normalize = (value) => value?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const stats = useMemo(() => {
    const projectVotes = votes.filter((vote) => vote.projet_id === project.id_projet);
    const yesVotes = projectVotes.filter((vote) => vote.valeur_vote === "oui").length;
    const totalVotes = projectVotes.length;
    const projectEvals = evaluations.filter((evaluation) => evaluation.projet_id === project.id_projet);
    const averageRating = projectEvals.length > 0
      ? Number((projectEvals.reduce((acc, current) => acc + current.note, 0) / projectEvals.length).toFixed(1))
      : 0;
    const timeDiff = new Date(project.date_fin).getTime() - new Date().getTime();
    const days = Math.ceil(timeDiff / (1000 * 3600 * 24));

    return {
      yesPercent: totalVotes > 0 ? Math.round((yesVotes / totalVotes) * 100) : 0,
      noPercent: totalVotes > 0 ? Math.round(((totalVotes - yesVotes) / totalVotes) * 100) : 0,
      totalVotes,
      averageRating,
      evaluationsCount: projectEvals.length,
      daysLeft: days > 0 ? days : 0,
    };
  }, [project, votes, evaluations]);

  const getStatusClass = (status) => {
    switch (normalize(status)) {
      case "en cours":
        return "en-cours";
      case "valide":
        return "valide";
      case "rejete":
        return "rejete";
      default:
        return "";
    }
  };

  const getTranslatedStatus = (status) => {
    switch (normalize(status)) {
      case "en cours":
        return t("statusInDebate");
      case "valide":
        return t("statusValidated");
      case "rejete":
        return t("statusRejected");
      default:
        return status;
    }
  };

  const getTranslatedType = (type) => {
    switch (normalize(type)) {
      case "consultation":
        return t("typeConsultation");
      case "projet":
        return t("typeProject");
      case "reforme":
        return t("typeReform");
      default:
        return type;
    }
  };

  const getTypeIcon = (type) => {
    switch (normalize(type)) {
      case "consultation":
        return "bi-chat-left-text-fill text-info";
      case "projet":
        return "bi-building-fill text-primary";
      case "reforme":
        return "bi-journal-check text-warning";
      default:
        return "bi-file-earmark-text";
    }
  };

  return (
    <div className="card card-premium h-100 d-flex flex-column">
      <div className="card-body d-flex flex-column p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="small text-uppercase fw-bold d-flex align-items-center gap-2">
            <i className={`bi ${getTypeIcon(project.type)}`}></i>
            <span className="text-secondary">{getTranslatedType(project.type)}</span>
          </span>
          <span className={`badge badge-status ${getStatusClass(project.statut)}`}>
            {getTranslatedStatus(project.statut)}
          </span>
        </div>

        <h5 className="card-title fw-bold mb-2 text-dark line-clamp-2 text-start" style={{ minHeight: "3rem" }}>
          {project.titre}
        </h5>

        <div className="small text-muted mb-3 d-flex align-items-center gap-1">
          <i className="bi bi-bank"></i>
          <span>{project.nom_institution}</span>
        </div>

        <p className="card-text text-secondary mb-4 text-sm line-clamp-3 flex-grow-1 text-start" style={{ fontSize: "0.9rem", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {project.description}
        </p>

        <div className="d-flex align-items-center gap-2 mb-3">
          <div className="text-warning small">
            {[...Array(5)].map((_, index) => (
              <i
                key={index}
                className={`bi ${index < Math.round(stats.averageRating) ? "bi-star-fill" : "bi-star"} me-1`}
              ></i>
            ))}
          </div>
          <span className="small fw-semibold text-dark">
            {stats.averageRating > 0 ? `${stats.averageRating}/5` : t("noRating")}
          </span>
          {stats.evaluationsCount > 0 && (
            <span className="small text-muted">
              ({stats.evaluationsCount} {t("evalsCount")})
            </span>
          )}
        </div>

        <div className="mb-4">
          <div className="d-flex justify-content-between small fw-medium text-dark mb-1">
            <span>{t("votesLabel")} ({stats.totalVotes})</span>
            <span className="text-muted">{stats.yesPercent}% {t("forLabel")} / {stats.noPercent}% {t("againstLabel")}</span>
          </div>
          <div className="vote-bar-container">
            <div className="vote-bar-oui" style={{ width: `${stats.yesPercent}%` }}></div>
            <div className="vote-bar-non" style={{ width: `${stats.noPercent}%` }}></div>
          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center mt-auto pt-3 border-top">
          <span className="small text-muted d-flex align-items-center gap-1">
            <i className="bi bi-clock"></i>
            {stats.daysLeft > 0 ? (
              <span>{t("daysLeft")} : <strong>{stats.daysLeft}{t("daysUnit")}</strong></span>
            ) : (
              <span className="text-danger fw-bold">{t("closed")}</span>
            )}
          </span>

          <button
            onClick={() => onViewDetails(project)}
            className="btn btn-outline-primary btn-sm px-3 rounded-pill"
          >
            {t("participateBtn")} <i className="bi bi-arrow-right-short ms-1"></i>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProjectCard;
