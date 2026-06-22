import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { apiService } from "../services/api";
import ProjectCard from "../components/ProjectCard";
import { useLanguage } from "../context/LanguageContext";

function Projects() {
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [votes, setVotes] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedProject, setSelectedProject] = useState(null);
  const [userVote, setUserVote] = useState(null);
  const [userRating, setUserRating] = useState(0);
  const [newComment, setNewComment] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  const normalize = (value) => value?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const isProjectOpenForVote = (status) => {
    const normalized = normalize(status);
    return normalized === "en cours" || normalized === "en_cours" || normalized === "encours";
  };

  const getCitizenEntityId = (user) => user?.user?.id;

  useEffect(() => {
    apiService.refreshSession().then((session) => {
      setCurrentUser(session);
      setSessionReady(true);
    });
  }, []);

  const translateStatus = (status) => {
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

  const getStatusClass = (status) => {
    switch (normalize(status)) {
      case "en cours":
        return "en-cours";
      case "valide":
        return "valide";
      case "rejete":
        return "rejete";
      default:
        return status?.toLowerCase() || "";
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const user = await apiService.refreshSession();
      setCurrentUser(user);

      const allProjects = await apiService.getProjects();
      setProjects(allProjects);

      const allVotes = await apiService.getVotes();
      setVotes(allVotes);

      const allEvals = await apiService.getEvaluations();
      setEvaluations(allEvals);

      const allComments = await apiService.getComments();
      setComments(allComments);

      const projId = searchParams.get("id");
      if (projId && allProjects.length > 0) {
        const found = allProjects.find((p) => p.id_projet === Number(projId));
        if (found) {
          handleSelectProject(found, allVotes, allEvals, user);
        }
      }
    } catch (err) {
      console.error("Erreur de chargement des données des projets", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!sessionReady) return;
    loadData();
  }, [searchParams, sessionReady]);

  useEffect(() => {
    let result = [...projects];

    if (searchQuery) {
      result = result.filter(
        (p) =>
          p.titre.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (typeFilter !== "all") {
      result = result.filter((p) => normalize(p.type) === normalize(typeFilter));
    }

    if (statusFilter !== "all") {
      result = result.filter((p) => normalize(p.statut) === normalize(statusFilter));
    }

    setFilteredProjects(result);
  }, [projects, searchQuery, typeFilter, statusFilter]);

  const handleSelectProject = (project, currentVotes = votes, currentEvals = evaluations, user = currentUser) => {
    setSelectedProject(project);

    const citizenId = getCitizenEntityId(user);
    if (user && user.role === "citoyen" && citizenId) {
      const existVote = currentVotes.find(
        (v) => v.citoyen_id === citizenId && v.projet_id === project.id_projet
      );
      setUserVote(existVote ? existVote.valeur_vote : null);

      const existEval = currentEvals.find(
        (e) => e.citoyen_id === citizenId && e.projet_id === project.id_projet
      );
      setUserRating(existEval ? existEval.note : 0);
    } else {
      setUserVote(null);
      setUserRating(0);
    }

    setSearchParams({ id: project.id_projet });
  };

  const handleCloseDetails = () => {
    setSelectedProject(null);
    setUserVote(null);
    setUserRating(0);
    setNewComment("");
    setSearchParams({});
  };

  const handleVote = async (value) => {
    if (!currentUser || currentUser.role !== "citoyen") {
      alert(t("projectVoteCitizenRequired"));
      return;
    }

    try {
      await apiService.castVote(currentUser.user.id, "project", selectedProject.id_projet, value);
      setUserVote(value);
      const allVotes = await apiService.getVotes();
      setVotes(allVotes);
    } catch (err) {
      alert(`${t("projectVoteError")} ${err.message}`);
    }
  };

  const handleRating = async (rating) => {
    if (!currentUser || currentUser.role !== "citoyen") {
      alert(t("projectRatingCitizenRequired"));
      return;
    }

    try {
      await apiService.createEvaluation(rating, currentUser.user.id, selectedProject.id_projet);
      setUserRating(rating);
      const allEvals = await apiService.getEvaluations();
      setEvaluations(allEvals);
    } catch (err) {
      alert(`${t("projectRatingError")} ${err.message}`);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    if (!currentUser || currentUser.role !== "citoyen") {
      alert(t("projectCommentCitizenRequired"));
      return;
    }

    try {
      const created = await apiService.createComment(
        newComment,
        currentUser.user.id,
        "project",
        selectedProject.id_projet
      );
      setComments([created, ...comments]);
      setNewComment("");
    } catch (err) {
      alert(`${t("projectCommentError")} ${err.message}`);
    }
  };

  const handleCommentDelete = async (commentId) => {
    if (!window.confirm(t("projectCommentDeleteConfirm"))) return;

    try {
      await apiService.deleteComment(commentId);
      setComments(comments.filter((c) => c.id_commentaire !== commentId));
    } catch (err) {
      alert(`${t("projectCommentDeleteError")} ${err.message}`);
    }
  };

  const getSelectedProjectStats = () => {
    if (!selectedProject) return { yesPercent: 0, noPercent: 0, total: 0, average: 0 };

    const projVotes = votes.filter((v) => v.projet_id === selectedProject.id_projet);
    const yes = projVotes.filter((v) => v.valeur_vote === "oui").length;
    const total = projVotes.length;
    const yesPercent = total > 0 ? Math.round((yes / total) * 100) : 0;
    const noPercent = total > 0 ? 100 - yesPercent : 0;

    const projEvals = evaluations.filter((e) => e.projet_id === selectedProject.id_projet);
    const average =
      projEvals.length > 0
        ? (projEvals.reduce((acc, curr) => acc + curr.note, 0) / projEvals.length).toFixed(1)
        : 0;

    return { yesPercent, noPercent, total, average };
  };

  const { yesPercent, noPercent, total: totalVotes, average: averageRating } = getSelectedProjectStats();
  const isRtl = language === "ar";
  const projectComments = comments.filter((c) => c.projet_id === selectedProject?.id_projet);

  return (
    <div className="container py-5 animate-fade-in fade-in-entry position-relative overflow-hidden">
      {!selectedProject && (
        <>
          <div
            className="position-absolute bg-primary opacity-10 rounded-circle"
            style={{
              width: "400px",
              height: "400px",
              top: "-100px",
              right: isRtl ? "unset" : "-100px",
              left: isRtl ? "-100px" : "unset",
              zIndex: 0,
            }}
          />
          <div
            className="position-absolute bg-secondary opacity-10 rounded-circle"
            style={{
              width: "300px",
              height: "300px",
              bottom: "-50px",
              left: isRtl ? "unset" : "-50px",
              right: isRtl ? "-50px" : "unset",
              zIndex: 0,
            }}
          />
        </>
      )}

      {selectedProject ? (
        <div className="row g-4">
          <div className="col-12 col-lg-8">
            <div className="card card-premium p-4 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <button onClick={handleCloseDetails} className="btn btn-light btn-sm rounded-pill border">
                  <i className="bi bi-arrow-left me-1"></i>
                  {t("projectBackButton")}
                </button>
                <span className={`badge badge-status ${getStatusClass(selectedProject.statut)}`}>
                  {translateStatus(selectedProject.statut)}
                </span>
              </div>

              <h2 className="fw-bold text-dark mb-2">{selectedProject.titre}</h2>

              <div className="d-flex flex-wrap gap-3 text-muted small mb-4">
                <span>
                  <i className="bi bi-bank me-1"></i>
                  {selectedProject.nom_institution}
                </span>
                <span>
                  <i className="bi bi-tag me-1"></i>
                  {t("projectTypeLabel")} : <strong>{selectedProject.type}</strong>
                </span>
                <span>
                  <i className="bi bi-calendar-event me-1"></i>
                  {t("projectDatesLabel")} {selectedProject.date_debut} — {selectedProject.date_fin}
                </span>
              </div>

              <h5 className="fw-bold text-dark mb-3">{t("projectDescriptionTitle")}</h5>
              <p className="text-secondary leading-relaxed mb-0" style={{ whiteSpace: "pre-line" }}>
                {selectedProject.description}
              </p>
            </div>

            <div className="card card-premium p-4">
              <h5 className="fw-bold text-dark mb-4">
                <i className="bi bi-chat-dots text-primary me-2"></i>
                {t("projectDiscussionTitle")} ({projectComments.length})
              </h5>

              {currentUser && currentUser.role === "citoyen" ? (
                <form onSubmit={handleCommentSubmit} className="mb-4">
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">{t("projectCommentLabel")}</label>
                    <textarea
                      rows="3"
                      className="form-control bg-light"
                      placeholder={t("projectCommentPlaceholder")}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm rounded-pill px-4">
                    {t("projectCommentSubmit")}
                  </button>
                </form>
              ) : (
                <div className="alert bg-light border p-3 text-center rounded-3 mb-4 small">
                  <i className="bi bi-info-circle text-primary me-2"></i>
                  {t("loginAsCitizenPrompt")}{" "}
                  <Link to="/login" className="fw-bold">
                    {t("loginAsCitizenLink")}
                  </Link>
                  .
                </div>
              )}

              <div className="d-flex flex-column gap-3">
                {projectComments.map((comm) => (
                  <div
                    className="p-3 rounded-3 border profile-field"
                    key={comm.id_commentaire}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <div>
                        <strong className="text-dark me-2">{comm.nom_citoyen}</strong>
                        <span className="small text-muted">{comm.date_commentaire}</span>
                      </div>
                      {currentUser &&
                        (currentUser.role === "admin" ||
                          (currentUser.role === "citoyen" && currentUser.user.id === comm.citoyen_id)) && (
                          <button
                            onClick={() => handleCommentDelete(comm.id_commentaire)}
                            className="btn btn-link text-danger p-0 border-0"
                            title={t("projectCommentDeleteTitle")}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        )}
                    </div>
                    <p className="text-secondary mb-0 small" style={{ whiteSpace: "pre-line" }}>
                      {comm.contenu}
                    </p>
                  </div>
                ))}

                {projectComments.length === 0 && (
                  <div className="empty-state py-4">
                    <i className="bi bi-chat"></i>
                    <p className="text-muted small mb-0">{t("projectNoComments")}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-4">
            <div className="card card-premium p-4 mb-4 text-center">
              <h5 className="fw-bold text-dark mb-3">
                <i className="bi bi-bar-chart text-primary me-2"></i>
                {t("consultationTitle")}
              </h5>
              <div className="display-6 fw-extrabold text-primary mb-1">{totalVotes}</div>
              <p className="text-muted small mb-4">{t("consultationVotesTotal")}</p>

              <div className="mb-4 text-start">
                <div className="d-flex justify-content-between small fw-medium mb-1">
                  <span className="text-success">
                    <i className="bi bi-check-circle-fill me-1"></i>
                    {t("forLabel")} ({yesPercent}%)
                  </span>
                  <span className="text-danger">
                    <i className="bi bi-dash-circle-fill me-1"></i>
                    {t("againstLabel")} ({noPercent}%)
                  </span>
                </div>
                <div className="vote-bar-container" style={{ height: "14px", borderRadius: "7px" }}>
                  <div className="vote-bar-oui" style={{ width: `${yesPercent}%` }}></div>
                  <div className="vote-bar-non" style={{ width: `${noPercent}%` }}></div>
                </div>
              </div>

              {isProjectOpenForVote(selectedProject.statut) ? (
                currentUser && currentUser.role === "citoyen" ? (
                  <div className="border-top pt-4">
                    <h6 className="fw-semibold text-dark mb-3">{t("voteYourVote")}</h6>
                    <div className="d-flex gap-2">
                      <button
                        onClick={() => handleVote("oui")}
                        className={`btn w-50 rounded-pill ${userVote === "oui" ? "btn-success" : "btn-outline-success"}`}
                      >
                        <i className="bi bi-hand-thumbs-up-fill me-2"></i>
                        {t("voteFor")}
                      </button>
                      <button
                        onClick={() => handleVote("non")}
                        className={`btn w-50 rounded-pill ${userVote === "non" ? "btn-danger" : "btn-outline-danger"}`}
                      >
                        <i className="bi bi-hand-thumbs-down-fill me-2"></i>
                        {t("voteAgainst")}
                      </button>
                    </div>
                    {userVote && (
                      <p className="text-muted small mt-2 mb-0">
                        {t("voteYouVoted")}{" "}
                        <strong>{userVote === "oui" ? t("voteForShort") : t("voteAgainstShort")}</strong>.{" "}
                        {t("voteCanChange")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="border-top pt-3 text-muted small">{t("voteCitizenRequired")}</div>
                )
              ) : (
                <div className="border-top pt-3 text-danger fw-bold small">{t("voteClosed")}</div>
              )}
            </div>

            <div className="card card-premium p-4 mb-4 text-center">
              <h5 className="fw-bold text-dark mb-2">
                <i className="bi bi-star text-warning me-2"></i>
                {t("evaluationTitle")}
              </h5>
              <div className="display-5 fw-extrabold text-warning mb-1">
                {averageRating > 0 ? averageRating : "-"}
              </div>
              <p className="text-muted small mb-4">{t("evaluationAverageLabel")}</p>

              {currentUser && currentUser.role === "citoyen" ? (
                <div className="border-top pt-3">
                  <h6 className="fw-semibold text-dark mb-2">{t("evaluationYourNote")}</h6>
                  <div className="star-rating mb-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <i
                        key={star}
                        onClick={() => handleRating(star)}
                        className={`star bi ${star <= userRating ? "bi-star-fill selected" : "bi-star"}`}
                      ></i>
                    ))}
                  </div>
                  <p className="text-muted small mb-0">
                    {userRating > 0
                      ? t("evaluationYouRated").replace("{rating}", userRating)
                      : t("evaluationRatingPrompt")}
                  </p>
                </div>
              ) : (
                <div className="border-top pt-2 text-muted small">{t("projectRatingCitizenRequired")}</div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="page-header-band mb-4">
            <div className="row align-items-center g-3" style={{ position: "relative", zIndex: 1 }}>
              <div className="col-12 col-md-7">
                <span
                  className="badge bg-white text-primary rounded-pill px-3 py-2 fw-semibold mb-2 d-inline-block"
                  style={{ fontSize: "0.78rem", opacity: 0.9 }}
                >
                  <i className="bi bi-compass me-2"></i>
                  {t("projectsCatalogBadge")}
                </span>
                <h2 className="fw-bold text-white mb-1" style={{ letterSpacing: "-0.5px" }}>
                  {t("selectedProjectCatalogTitle")}
                </h2>
                <p className="mb-0 text-white" style={{ opacity: 0.82 }}>
                  {t("selectedProjectCatalogDesc")}
                </p>
              </div>
              <div className="col-12 col-md-5">
                <div className="input-group shadow-sm" style={{ borderRadius: "12px", overflow: "hidden" }}>
                  <span className="input-group-text bg-white border-end-0 text-muted">
                    <i className="bi bi-search"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0"
                    placeholder={t("searchPlaceholder")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-12 col-md-4 col-lg-3">
              <div className="card card-premium p-4">
                <h6 className="fw-bold text-dark mb-3">
                  <i className="bi bi-funnel-fill text-primary me-2"></i>
                  {t("filtersTitle")}
                </h6>

                <div className="mb-3">
                  <label className="form-label small fw-semibold text-dark">{t("filtersTypeLabel")}</label>
                  <select
                    className="form-select bg-light small"
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                  >
                    <option value="all">{t("filtersAllTypes")}</option>
                    <option value="projet">{t("filtersProjectType")}</option>
                    <option value="consultation">{t("filtersConsultationType")}</option>
                    <option value="réforme">{t("filtersReformType")}</option>
                  </select>
                </div>

                <div className="mb-0">
                  <label className="form-label small fw-semibold text-dark">{t("filtersStatusLabel")}</label>
                  <select
                    className="form-select bg-light small"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">{t("filtersAllStatus")}</option>
                    <option value="en cours">{t("filtersOngoing")}</option>
                    <option value="validé">{t("filtersValidated")}</option>
                    <option value="rejeté">{t("filtersRejected")}</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="col-12 col-md-8 col-lg-9">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">{t("loading")}</span>
                  </div>
                  <p className="text-muted mt-2 small">{t("loadingProjects")}</p>
                </div>
              ) : (
                <>
                  <div className="row g-4">
                    {filteredProjects.map((proj) => (
                      <div className="col-12 col-md-6" key={proj.id_projet}>
                        <ProjectCard
                          project={proj}
                          votes={votes}
                          evaluations={evaluations}
                          onViewDetails={handleSelectProject}
                        />
                      </div>
                    ))}
                  </div>

                  {filteredProjects.length === 0 && (
                    <div className="text-center py-5 card card-premium">
                      <i className="bi bi-file-earmark-x fs-1 text-muted mb-3 d-block"></i>
                      <h5 className="fw-bold text-dark">{t("noProjectsFoundTitle")}</h5>
                      <p className="text-secondary small mb-0">{t("noProjectsFoundDesc")}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Projects;
