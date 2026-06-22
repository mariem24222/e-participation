import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { apiService } from "../services/api";
import { useLanguage } from "../context/LanguageContext";

function InstitutionDashboard() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [searchParamsObj, setSearchParamsObj] = useSearchParams();
  const activeTab = searchParamsObj.get("tab") || "dashboard";

  const [currentInst, setCurrentInst] = useState(null);
  const [loading, setLoading] = useState(true);

  // Projets & Idées & Votes
  const [myProjects, setMyProjects] = useState([]);
  const [myRelatedIdeas, setMyRelatedIdeas] = useState([]);
  const [citizensList, setCitizensList] = useState([]);
  
  // Statistiques globales institution
  const [stats, setStats] = useState({
    projectsCount: 0,
    ideasCount: 0,
    votesCount: 0,
    averageRating: 0
  });

  // Formulaire Projet
  const [projTitle, setProjTitle] = useState("");
  const [projDescription, setProjDescription] = useState("");
  const [projType, setProjType] = useState("projet");
  const [projDateDebut, setProjDateDebut] = useState("");
  const [projDateFin, setProjDateFin] = useState("");
  const [projectSuccess, setProjectSuccess] = useState(false);

  // Formulaire Notification
  const [notifTarget, setNotifTarget] = useState("all"); // "all" ou id_citoyen
  const [notifMessage, setNotifMessage] = useState("");
  const [notifSuccess, setNotifSuccess] = useState(false);

  // Sélection pour vue détaillée analytique
  const [selectedProjAnalytics, setSelectedProjAnalytics] = useState(null);
  const [selectedProjVotes, setSelectedProjVotes] = useState({ yes: 0, no: 0, total: 0 });
  const [selectedProjComments, setSelectedProjComments] = useState([]);

  const loadData = async () => {
    setLoading(true);
    const userSession = await apiService.refreshSession();
    if (!userSession || userSession.role !== "institution") {
      navigate("/login");
      return;
    }
    setCurrentInst(userSession.user);

    try {
      const instId = Number(userSession.user.id);

      // 1. Charger tous les projets de cette institution
      const allProjects = await apiService.getProjects();
      const instProjects = allProjects.filter((p) => Number(p.institution_id) === instId);
      setMyProjects(instProjects);

      // 2. Charger toutes les idées reliées à ses projets ou générales
      const allIdeas = await apiService.getIdeas();
      const relatedIdeas = allIdeas.filter(i => {
        if (!i.projet_id) return false;
        const proj = instProjects.find(p => p.id_projet === i.projet_id);
        return !!proj;
      });
      setMyRelatedIdeas(relatedIdeas);

      // 3. Calculer les statistiques
      const allVotes = await apiService.getVotes();
      const allEvals = await apiService.getEvaluations();
      
      const projectIds = instProjects.map(p => p.id_projet);
      const totalVotes = allVotes.filter(v => projectIds.includes(v.projet_id)).length;
      
      const relatedEvals = allEvals.filter(e => projectIds.includes(e.projet_id));
      const average = relatedEvals.length > 0
        ? (relatedEvals.reduce((acc, curr) => acc + curr.note, 0) / relatedEvals.length).toFixed(1)
        : 0;

      setStats({
        projectsCount: instProjects.length,
        ideasCount: relatedIdeas.length,
        votesCount: totalVotes,
        averageRating: average
      });

      // 4. Charger la liste des citoyens pour l'envoi ciblé de notifications
      const usersData = await apiService.getUsers();
      setCitizensList(usersData.citizens);

      // Par défaut, sélectionner le premier projet pour l'onglet Analyse
      if (instProjects.length > 0) {
        handleSelectAnalytics(instProjects[0], allVotes);
      }

    } catch (err) {
      console.error("Erreur de chargement de l'espace institutionnel", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchParamsObj]);

  const handleTabChange = (tabName) => {
    setSearchParamsObj({ tab: tabName });
  };

  const handleSelectAnalytics = async (proj, allVotes = null) => {
    setSelectedProjAnalytics(proj);
    try {
      const votesData = allVotes || await apiService.getVotes();
      const projVotes = votesData.filter(v => v.projet_id === proj.id_projet);
      const yes = projVotes.filter(v => v.valeur_vote === "oui").length;
      setSelectedProjVotes({
        yes,
        no: projVotes.length - yes,
        total: projVotes.length
      });

      const allComments = await apiService.getComments();
      const projComments = allComments.filter(c => c.projet_id === proj.id_projet);
      setSelectedProjComments(projComments);
    } catch (err) {
      console.error(err);
    }
  };

  // Création projet
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projTitle.trim() || !projDescription.trim() || !projDateDebut || !projDateFin) return;

    try {
      await apiService.createProject(
        projTitle,
        projDescription,
        projType,
        projDateDebut,
        projDateFin,
        currentInst.id
      );

      setProjTitle("");
      setProjDescription("");
      setProjDateDebut("");
      setProjDateFin("");
      setProjectSuccess(true);
      
      // Recharger
      loadData();
      
      setTimeout(() => setProjectSuccess(false), 3000);
    } catch (err) {
      alert(t("institutionProjectError") + " " + err.message);
    }
  };

  // Statut Idée Citoyenne
  const handleIdeaStatus = async (ideaId, newStatus) => {
    try {
      await apiService.updateIdeaStatus(ideaId, newStatus);
      
      // Mettre à jour localement
      setMyRelatedIdeas(
        myRelatedIdeas.map(i => i.id_idee === ideaId ? { ...i, statut: newStatus } : i)
      );
    } catch (err) {
      alert("Erreur : " + err.message);
    }
  };

  // Envoyer notification
  const handleSendNotification = async (e) => {
    e.preventDefault();
    if (!notifMessage.trim()) return;

    try {
      await apiService.createNotification(
        notifMessage,
        "système",
        "citoyen",
        notifTarget
      );
      setNotifMessage("");
      setNotifSuccess(true);
      setTimeout(() => setNotifSuccess(false), 3000);
    } catch (err) {
      alert(t("institutionNotificationError") + " " + err.message);
    }
  };

  if (loading || !currentInst) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">{t("loading")}</span>
        </div>
      </div>
    );
  }

  const isRtl = language === "ar";

  return (
    <div className="container py-4 animate-fade-in fade-in-entry position-relative overflow-hidden">
      <div className="position-absolute bg-primary opacity-10 rounded-circle" style={{ width: "400px", height: "400px", top: "-100px", right: isRtl ? "unset" : "-100px", left: isRtl ? "-100px" : "unset", zIndex: -1 }}></div>
      <div className="position-absolute bg-secondary opacity-10 rounded-circle" style={{ width: "300px", height: "300px", bottom: "-50px", left: isRtl ? "unset" : "-50px", right: isRtl ? "-50px" : "unset", zIndex: -1 }}></div>
      
      <div className="dashboard-header-banner">
        <div>
          <span className="text-uppercase text-primary fw-bold font-heading small" style={{ letterSpacing: "1px" }}>{t("institutionPublicTag")}</span>
          <h2 className="fw-bold text-dark mb-0">{currentInst.nom}</h2>
          <p className="text-secondary small mb-0">{currentInst.type_institution} • {t("institutionActiveListening")}</p>
        </div>
        <div className="mt-3 mt-sm-0 bg-primary-subtle text-primary px-4 py-2 rounded-pill fw-semibold small d-inline-flex align-items-center gap-2">
          <i className="bi bi-bank"></i>
          <span>{t("institutionOfficialSpaceLabel")}</span>
        </div>
      </div>

      <div className="dashboard-grid">
        
        {/* MENU LATÉRAL */}
        <div className="sidebar-menu">
          <button
            onClick={() => handleTabChange("dashboard")}
            className={`sidebar-link border-0 text-start ${activeTab === "dashboard" ? "active" : ""}`}
          >
            <i className="bi bi-grid-fill"></i>{t("institutionDashboardTab")}
          </button>
          <button
            onClick={() => handleTabChange("publish")}
            className={`sidebar-link border-0 text-start ${activeTab === "publish" ? "active" : ""}`}
          >
            <i className="bi bi-plus-circle-fill"></i>{t("institutionPublishTab")}
          </button>
          <button
            onClick={() => handleTabChange("ideas")}
            className={`sidebar-link border-0 text-start ${activeTab === "ideas" ? "active" : ""}`}
          >
            <i className="bi bi-lightbulb-fill"></i>{t("institutionCitizenIdeasTab")}
            {myRelatedIdeas.filter(i => i.statut === "en attente").length > 0 && (
              <span className="badge bg-warning text-dark rounded-pill ms-auto">
                {myRelatedIdeas.filter(i => i.statut === "en attente").length}
              </span>
            )}
          </button>
          <button
            onClick={() => handleTabChange("notify")}
            className={`sidebar-link border-0 text-start ${activeTab === "notify" ? "active" : ""}`}
          >
            <i className="bi bi-megaphone-fill"></i>{t("institutionCommunicateTab")}
          </button>
          <button
            onClick={() => handleTabChange("analytics")}
            className={`sidebar-link border-0 text-start ${activeTab === "analytics" ? "active" : ""}`}
          >
            <i className="bi bi-bar-chart-line-fill"></i>{t("institutionAnalyticsTab")}
          </button>
        </div>

        {/* CONTENU PRINCIPAL */}
        <div className="main-content">
          
          {/* TAB 1 : DASHBOARD OVERVIEW */}
          {activeTab === "dashboard" && (
            <div className="animate-fade-in">
              <h4 className="fw-bold mb-4">{t("institutionDashboardTitle")}</h4>
              
              <div className="row g-3 mb-4">
                <div className="col-6 col-sm-3">
                  <div className="stat-card">
                    <div className="stat-icon primary">
                      <i className="bi bi-file-earmark-text"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.projectsCount}</h3>
                      <small className="text-muted small">{t("statProjects")}</small>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="stat-card">
                    <div className="stat-icon success">
                      <i className="bi bi-hand-thumbs-up"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.votesCount}</h3>
                      <small className="text-muted small">{t("institutionVotesReceived")}</small>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="stat-card">
                    <div className="stat-icon warning">
                      <i className="bi bi-lightbulb"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.ideasCount}</h3>
                      <small className="text-muted small">{t("institutionIdeasLinked")}</small>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="stat-card">
                    <div className="stat-icon secondary">
                      <i className="bi bi-star"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.averageRating > 0 ? `${stats.averageRating}/5` : "-"}</h3>
                      <small className="text-muted small">{t("institutionAverageLabel")}</small>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card card-premium p-4">
                <h5 className="fw-bold mb-3">{t("institutionProjectsTableTitle")}</h5>
                {myProjects.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table align-middle">
                      <thead className="table-light">
                        <tr className="small text-muted font-heading">
                          <th>{t("institutionProjectTableHeaderTitle")}</th>
                          <th>{t("institutionProjectTableHeaderType")}</th>
                          <th>{t("institutionProjectTableHeaderDates")}</th>
                          <th>{t("institutionProjectTableHeaderStatus")}</th>
                          <th>{t("institutionProjectTableHeaderAction")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myProjects.map(p => (
                          <tr key={p.id_projet} className="small text-secondary">
                            <td><strong className="text-dark">{p.titre}</strong></td>
                            <td className="text-capitalize">{p.type}</td>
                            <td>{p.date_debut} {t("institutionDateRangeTo")} {p.date_fin}</td>
                            <td>
                              <span className={`badge badge-status ${p.statut.toLowerCase()}`}>{p.statut}</span>
                            </td>
                            <td>
                              <button 
                                onClick={() => {
                                  handleSelectAnalytics(p);
                                  handleTabChange("analytics");
                                }} 
                                className="btn btn-outline-primary btn-xs py-1 px-2.5 rounded-pill"
                                style={{ fontSize: '0.75rem' }}
                              >
                                {t("institutionAnalyzeButton")}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted text-center py-4 small mb-0">{t("institutionNoProjects")}</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2 : PUBLIER UN PROJET */}
          {activeTab === "publish" && (
            <div className="animate-fade-in card card-premium p-4">
              <h5 className="fw-bold mb-3"><i className="bi bi-file-earmark-plus text-primary me-2"></i>{t("institutionPublishTitle")}</h5>
              <p className="text-secondary small">{t("institutionPublishDesc")}</p>

              {projectSuccess && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2.5 rounded-3 mb-3 small">
                  <i className="bi bi-check-circle-fill"></i>
                  <span>{t("institutionProjectPublishedSuccess")}</span>
                </div>
              )}

              <form onSubmit={handleCreateProject}>
                <div className="row">
                  <div className="col-12 col-md-8 mb-3">
                    <label className="form-label small fw-semibold text-dark">{t("institutionProjectTitleLabel")}</label>
                    <input
                      type="text"
                      className="form-control bg-light"
                      placeholder={t("institutionProjectTitlePlaceholder")}
                      value={projTitle}
                      onChange={(e) => setProjTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-4 mb-3">
                    <label className="form-label small fw-semibold text-dark">{t("institutionProjectTypeLabel")}</label>
                    <select
                      className="form-select bg-light small"
                      value={projType}
                      onChange={(e) => setProjType(e.target.value)}
                    >
                      <option value="projet">{t("institutionProjectTypeOptionProject")}</option>
                      <option value="consultation">{t("institutionProjectTypeOptionConsultation")}</option>
                      <option value="réforme">{t("institutionProjectTypeOptionReform")}</option>
                    </select>
                  </div>
                </div>

                <div className="row">
                  <div className="col-12 col-sm-6 mb-3">
                    <label className="form-label small fw-semibold text-dark">{t("institutionProjectStartDateLabel")}</label>
                    <input
                      type="date"
                      className="form-control bg-light"
                      value={projDateDebut}
                      onChange={(e) => setProjDateDebut(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-sm-6 mb-3">
                    <label className="form-label small fw-semibold text-dark">{t("institutionProjectEndDateLabel")}</label>
                    <input
                      type="date"
                      className="form-control bg-light"
                      value={projDateFin}
                      onChange={(e) => setProjDateFin(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-semibold text-dark">{t("institutionProjectDescriptionLabel")}</label>
                  <textarea
                    rows="5"
                    className="form-control bg-light"
                    placeholder="Détaillez le projet, son budget estimé, ses objectifs écologiques et sociaux, et les critères d'évaluation..."
                    value={projDescription}
                    onChange={(e) => setProjDescription(e.target.value)}
                    required
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary rounded-pill px-4">
                  <i className="bi bi-cloud-upload-fill me-1"></i>{t("institutionPublishProjectButton")}
                </button>
              </form>
            </div>
          )}

          {/* TAB 3 : IDÉES CITOYENNES */}
          {activeTab === "ideas" && (
            <div className="animate-fade-in card card-premium p-4">
              <h5 className="fw-bold mb-3"><i className="bi bi-lightbulb text-warning me-2"></i>{t("institutionIdeasTitle")}</h5>
              <p className="text-secondary small">{t("institutionIdeasDesc")}</p>

              <div className="d-flex flex-column gap-3">
                {myRelatedIdeas.map(idea => (
                  <div className="p-3 rounded-3 border" style={{ background: "rgba(92,60,252,0.02)", borderColor: "rgba(226,232,240,0.7)", transition: "all 0.2s ease" }} key={idea.id_idee}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="small text-muted font-heading">
                        {t("byAuthor")} : <strong>{idea.nom_citoyen}</strong> • Projet : {idea.titre_projet}
                      </span>
                      <span className={`badge badge-status ${idea.statut.toLowerCase()}`}>{idea.statut}</span>
                    </div>
                    <h6 className="fw-bold text-dark">{idea.titre}</h6>
                    <p className="text-secondary small mb-3">{idea.description}</p>
                    
                    {idea.statut === "en attente" && (
                      <div className="d-flex gap-2">
                        <button
                          onClick={() => handleIdeaStatus(idea.id_idee, "acceptée")}
                          className="btn btn-success btn-sm rounded-pill"
                        >
                          <i className="bi bi-check-lg me-1"></i>{t("institutionIdeaAcceptButton")}
                        </button>
                        <button
                          onClick={() => handleIdeaStatus(idea.id_idee, "refusée")}
                          className="btn btn-outline-danger btn-sm rounded-pill"
                        >
                          <i className="bi bi-x-lg me-1"></i>{t("institutionIdeaRejectButton")}
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {myRelatedIdeas.length === 0 && (
                  <p className="text-muted text-center py-4 mb-0 small">{t("institutionNoIdeas")}</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 4 : COMMUNIQUER (NOTIFICATIONS) */}
          {activeTab === "notify" && (
            <div className="animate-fade-in card card-premium p-4">
              <h5 className="fw-bold mb-3"><i className="bi bi-megaphone text-primary me-2"></i>{t("institutionNotifyTitle")}</h5>
              <p className="text-secondary small">{t("institutionNotifyDesc")}</p>

              {notifSuccess && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2.5 rounded-3 mb-3 small">
                  <i className="bi bi-check-circle-fill"></i>
                  <span>{t("institutionNotificationSuccess")}</span>
                </div>
              )}

              <form onSubmit={handleSendNotification}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-dark">{t("institutionNotifyTargetLabel")}</label>
                  <select
                    className="form-select bg-light small"
                    value={notifTarget}
                    onChange={(e) => setNotifTarget(e.target.value)}
                  >
                    <option value="all">{t("adminBroadcastAllCitizens")}</option>
                    {citizensList.map(c => (
                      <option value={c.id_citoyen} key={c.id_citoyen}>
                        {c.nom} ({c.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-semibold text-dark">{t("institutionNotifyMessageLabel")}</label>
                  <textarea
                    rows="4"
                    className="form-control bg-light"
                    placeholder={t("institutionNotifyMessagePlaceholder")}
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    required
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary rounded-pill px-4">
                  <i className="bi bi-send-fill me-1"></i>{t("institutionSendNotificationButton")}
                </button>
              </form>
            </div>
          )}

          {/* TAB 5 : ANALYSES & VOTES */}
          {activeTab === "analytics" && (
            <div className="animate-fade-in">
              
              {/* SÉLECTEUR DE PROJET */}
              <div className="card card-premium p-4 mb-4">
                <div className="row align-items-center">
                  <div className="col-12 col-md-4">
                    <label className="form-label small fw-semibold text-dark mb-0">{t("institutionAnalyzeProjectLabel")}</label>
                  </div>
                  <div className="col-12 col-md-8">
                    <select
                      className="form-select bg-light small"
                      value={selectedProjAnalytics?.id_projet || ""}
                      onChange={(e) => {
                        const found = myProjects.find(p => p.id_projet === Number(e.target.value));
                        if (found) handleSelectAnalytics(found);
                      }}
                    >
                      {myProjects.map(p => (
                        <option value={p.id_projet} key={p.id_projet}>{p.titre}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {selectedProjAnalytics ? (
                <div className="row g-4">
                  
                  {/* Stats votes */}
                  <div className="col-12 col-md-6">
                    <div className="card card-premium p-4 h-100 text-center">
                      <h6 className="fw-bold mb-3">{t("institutionAnalyticsTitle")}</h6>
                      <div className="display-6 fw-bold text-primary mb-2">
                        {selectedProjVotes.total}
                      </div>
                      <p className="text-muted small mb-4">{t("institutionVotesReceived")}</p>

                      {/* Barre visuelle */}
                      <div className="text-start">
                        <div className="d-flex justify-content-between small fw-medium mb-1">
                          <span className="text-success">Pour : {selectedProjVotes.yes}</span>
                          <span className="text-danger">Contre : {selectedProjVotes.no}</span>
                        </div>
                        <div className="vote-bar-container" style={{ height: '14px', borderRadius: '7px' }}>
                          <div
                            className="vote-bar-oui"
                            style={{
                              width: `${selectedProjVotes.total > 0 ? (selectedProjVotes.yes / selectedProjVotes.total) * 100 : 50}%`
                            }}
                          ></div>
                          <div
                            className="vote-bar-non"
                            style={{
                              width: `${selectedProjVotes.total > 0 ? (selectedProjVotes.no / selectedProjVotes.total) * 100 : 50}%`
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Liste des avis et commentaires */}
                  <div className="col-12">
                    <div className="card card-premium p-4">
                      <h6 className="fw-bold mb-3">{t("institutionCommentsTitle")}</h6>
                      <div className="d-flex flex-column gap-3">
                        {selectedProjComments.map(comm => (
                          <div className="p-3 bg-light rounded-3 border text-start" key={comm.id_commentaire}>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <strong className="text-dark small">{comm.nom_citoyen}</strong>
                              <span className="text-muted small" style={{ fontSize: '0.75rem' }}>{comm.date_commentaire}</span>
                            </div>
                            <p className="text-secondary small mb-0">{comm.contenu}</p>
                          </div>
                        ))}
                        {selectedProjComments.length === 0 && (
                          <p className="text-center text-muted small py-4 mb-0">{t("institutionNoCommentsText")}</p>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              ) : (
                <div className="card p-5 text-center border">
                  <p className="text-muted mb-0">{t("institutionNoAnalysisText")}</p>
                </div>
              )}
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

export default InstitutionDashboard;




