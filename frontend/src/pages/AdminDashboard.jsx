import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { apiService } from "../services/api";
import { useLanguage } from "../context/LanguageContext";

function AdminDashboard() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "dashboard";

  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  // Données
  const [citizens, setCitizens] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [comments, setComments] = useState([]);
  const [stats, setStats] = useState({
    citizensCount: 0,
    institutionsCount: 0,
    projectsCount: 0,
    ideasCount: 0,
    votesCount: 0,
    commentsCount: 0,
    votesDistribution: { oui: 0, non: 0 },
    projectsDistribution: { en_cours: 0, valide: 0, rejete: 0 }
  });

  // Formulaire Broadcast
  const [broadcastTarget, setBroadcastTarget] = useState("all-citizens"); // "all-citizens", "all-institutions"
  const [broadcastMsg, setBroadcastMsg] = useState("");
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  // Formulaire Création Institution
  const [instNom, setInstNom] = useState("");
  const [instEmail, setInstEmail] = useState("");
  const [instPassword, setInstPassword] = useState("");
  const [showInstPassword, setShowInstPassword] = useState(false);
  const [instType, setInstType] = useState("Commune");
  const [instError, setInstError] = useState("");
  const [instSuccess, setInstSuccess] = useState("");
  const [instLoading, setInstLoading] = useState(false);

  const handleCreateInstitution = async (e) => {
    e.preventDefault();
    if (!instNom || !instEmail || !instPassword) {
      setInstError(t("adminFillAllFields"));
      return;
    }
    setInstError("");
    setInstSuccess("");
    setInstLoading(true);
    try {
      await apiService.registerInstitution(instNom, instEmail, instPassword, instType);
      setInstSuccess(t("adminInstitutionCreateSuccess"));
      setInstNom("");
      setInstEmail("");
      setInstPassword("");
      setInstType("Commune");
      // Recharger les données
      const usersData = await apiService.getUsers();
      setInstitutions(usersData.institutions);
      // Mettre à jour stats
      const statsData = await apiService.getStats();
      setStats(statsData);
      setTimeout(() => setInstSuccess(""), 3000);
    } catch (err) {
      setInstError(err.message || t("adminInstitutionCreateError"));
    } finally {
      setInstLoading(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    const userSession = await apiService.refreshSession();
    if (!userSession || userSession.role !== "admin") {
      navigate("/login");
      return;
    }
    setCurrentAdmin(userSession.user);

    try {
      // 1. Charger les stats globales
      const statsData = await apiService.getStats();
      setStats(statsData);

      // 2. Charger les listes d'utilisateurs
      const usersData = await apiService.getUsers();
      setCitizens(usersData.citizens);
      setInstitutions(usersData.institutions);

      // 3. Charger les contenus pour la modération
      const allProjects = await apiService.getProjects();
      setProjects(allProjects);

      const allIdeas = await apiService.getIdeas();
      setIdeas(allIdeas);

      const allComments = await apiService.getComments();
      setComments(allComments);

    } catch (err) {
      console.error("Erreur de chargement du dashboard admin", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchParams]);

  const handleTabChange = (tabName) => {
    setSearchParams({ tab: tabName });
  };

  // Activer/Bloquer un citoyen ou institution
  const handleToggleUserStatus = async (userRole, userId, currentStatus) => {
    try {
      await apiService.toggleUserStatus(userRole, userId, currentStatus);
      // Recharger les données
      loadData();
    } catch (err) {
      alert(t("adminStatusUpdateError") + " " + err.message);
    }
  };

  // Supprimer un commentaire
  const handleModerationDeleteComment = async (commentId) => {
    if (!window.confirm(t("adminDeleteCommentConfirm"))) return;

    try {
      await apiService.deleteComment(commentId);
      setComments(comments.filter(c => c.id_commentaire !== commentId));
      
      // Mettre à jour stats
      setStats(prev => ({ ...prev, commentsCount: prev.commentsCount - 1 }));
    } catch (err) {
      alert(t("adminDeleteCommentError") + " " + err.message);
    }
  };

  // Supprimer/Refuser une idée
  const handleModerationCancelIdea = async (ideaId) => {
    if (!window.confirm(t("adminRejectIdeaConfirm"))) return;

    try {
      await apiService.updateIdeaStatus(ideaId, "refusée");
      setIdeas(ideas.map(i => i.id_idee === ideaId ? { ...i, statut: "refusée" } : i));
    } catch (err) {
      alert(t("adminModerateIdeaError") + " " + err.message);
    }
  };

  // Modifier statut projet (décision institutionnelle/étatique finale)
  const handleProjectStatusChange = async (projectId, newStatus) => {
    try {
      await apiService.updateProjectStatus(projectId, newStatus);
      setProjects(projects.map(p => p.id_projet === projectId ? { ...p, statut: newStatus } : p));
      
      // Mettre à jour distribution dans stats
      loadData();
    } catch (err) {
      alert(t("adminProjectStatusError") + " " + err.message);
    }
  };

  // Envoyer notification globale (Broadcast)
  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastMsg.trim()) return;

    try {
      const destType = broadcastTarget === "all-citizens" ? "citoyen" : "institution";
      await apiService.createNotification(
        broadcastMsg,
        "système",
        destType,
        "all"
      );

      setBroadcastMsg("");
      setBroadcastSuccess(true);
      setTimeout(() => setBroadcastSuccess(false), 3000);
    } catch (err) {
      alert(t("adminBroadcastError") + " " + err.message);
    }
  };

  if (loading || !currentAdmin) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">{t("loading")}</span>
        </div>
      </div>
    );
  }

  const isRtl = language === "ar";
  const yesVotes = stats.votesDistribution?.oui || 0;
  const noVotes = stats.votesDistribution?.non || 0;
  const totalVotes = yesVotes + noVotes;
  const approvalRate = totalVotes > 0 ? ((yesVotes / totalVotes) * 100).toFixed(0) : 0;

  return (
    <div className="container py-4 animate-fade-in fade-in-entry position-relative overflow-hidden">
      <div className="position-absolute bg-primary opacity-10 rounded-circle" style={{ width: "400px", height: "400px", top: "-100px", right: isRtl ? "unset" : "-100px", left: isRtl ? "-100px" : "unset", zIndex: -1 }}></div>
      <div className="position-absolute bg-secondary opacity-10 rounded-circle" style={{ width: "300px", height: "300px", bottom: "-50px", left: isRtl ? "unset" : "-50px", right: isRtl ? "-50px" : "unset", zIndex: -1 }}></div>

      <div className="page-header-band mb-4">
        <div>
          <span className="text-uppercase fw-bold font-heading small" style={{ letterSpacing: "1px", opacity: 0.85 }}>{t("adminPanelBadge")}</span>
          <h2 className="fw-bold text-white mb-0">{t("adminPanelTitle")}</h2>
          <p className="small mb-0" style={{ opacity: 0.8 }}>{t("adminPanelDesc")}</p>
        </div>
        <div className="mt-3 mt-sm-0 bg-white bg-opacity-20 text-white border border-white border-opacity-25 px-4 py-2 rounded-pill fw-semibold small d-inline-flex align-items-center gap-2">
          <i className="bi bi-shield-lock-fill"></i>
          <span>{t("adminModeratorMode")}</span>
        </div>
      </div>

      <div className="dashboard-grid">
        
        {/* MENU LATÉRAL */}
        <div className="sidebar-menu">
          <button
            onClick={() => handleTabChange("dashboard")}
            className={`sidebar-link border-0 text-start ${activeTab === "dashboard" ? "active" : ""}`}
          >
            <i className="bi bi-speedometer2"></i>{t("adminOverviewTab")}
          </button>
          <button
            onClick={() => handleTabChange("citizens")}
            className={`sidebar-link border-0 text-start ${activeTab === "citizens" ? "active" : ""}`}
          >
            <i className="bi bi-people-fill"></i>{t("adminManageCitizens")}
          </button>
          <button
            onClick={() => handleTabChange("institutions")}
            className={`sidebar-link border-0 text-start ${activeTab === "institutions" ? "active" : ""}`}
          >
            <i className="bi bi-bank2"></i>{t("adminManageInstitutions")}
          </button>
          <button
            onClick={() => handleTabChange("moderation")}
            className={`sidebar-link border-0 text-start ${activeTab === "moderation" ? "active" : ""}`}
          >
            <i className="bi bi-shield-fill-exclamation"></i>{t("adminModerationTabLabel")}
          </button>
          <button
            onClick={() => handleTabChange("broadcast")}
            className={`sidebar-link border-0 text-start ${activeTab === "broadcast" ? "active" : ""}`}
          >
            <i className="bi bi-broadcast"></i>{t("adminBroadcastTabLabel")}
          </button>
        </div>

        {/* CONTENU PRINCIPAL */}
        <div className="main-content">
          
          {/* TAB 1 : VUE D'ENSEMBLE */}
          {activeTab === "dashboard" && (
            <div className="animate-fade-in">
              <h4 className="fw-bold mb-4">{t("adminOverviewTitle")}</h4>

              <div className="row g-3 mb-4">
                <div className="col-6 col-md-4">
                  <div className="stat-card">
                    <div className="stat-icon primary">
                      <i className="bi bi-people"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.citizensCount}</h3>
                      <small className="text-muted small">{t("adminCitizensCountLabel")}</small>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-4">
                  <div className="stat-card">
                    <div className="stat-icon secondary">
                      <i className="bi bi-bank"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.institutionsCount}</h3>
                      <small className="text-muted small">{t("adminInstitutionsCountLabel")}</small>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-4">
                  <div className="stat-card">
                    <div className="stat-icon success">
                      <i className="bi bi-file-earmark-text"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.projectsCount}</h3>
                      <small className="text-muted small">{t("adminProjectsCountLabel")}</small>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-4">
                  <div className="stat-card">
                    <div className="stat-icon warning">
                      <i className="bi bi-lightbulb"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.ideasCount}</h3>
                      <small className="text-muted small">{t("adminIdeasCountLabel")}</small>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-4">
                  <div className="stat-card text-success border-success-subtle">
                    <div className="stat-icon bg-success-subtle text-success">
                      <i className="bi bi-hand-thumbs-up"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold mb-0 text-success">{approvalRate}%</h3>
                      <small className="text-muted small">{t("adminApprovalRateLabel")}</small>
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-4">
                  <div className="stat-card">
                    <div className="stat-icon bg-danger-subtle text-danger">
                      <i className="bi bi-chat-dots"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.commentsCount}</h3>
                      <small className="text-muted small">{t("adminCommentsCountLabel")}</small>
                    </div>
                  </div>
                </div>
              </div>

              <div className="row g-4">
                <div className="col-12 col-md-6">
                  <div className="card card-premium p-4 h-100">
                    <h5 className="fw-bold mb-3">{t("adminProjectStatusesTitle")}</h5>
                    <div className="d-flex flex-column gap-2.5 small text-secondary">
                      <div>
                        <div className="d-flex justify-content-between mb-1">
                          <span>{t("adminProjectStatusOngoing")}</span>
                          <span className="fw-bold text-dark">{stats.projectsDistribution?.en_cours}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-warning" style={{ width: `${stats.projectsCount > 0 ? (stats.projectsDistribution?.en_cours / stats.projectsCount) * 100 : 0}%` }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="d-flex justify-content-between mb-1">
                          <span>{t("adminProjectStatusValidated")}</span>
                          <span className="fw-bold text-dark">{stats.projectsDistribution?.valide}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-success" style={{ width: `${stats.projectsCount > 0 ? (stats.projectsDistribution?.valide / stats.projectsCount) * 100 : 0}%` }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="d-flex justify-content-between mb-1">
                          <span>{t("adminProjectStatusRejected")}</span>
                          <span className="fw-bold text-dark">{stats.projectsDistribution?.rejete}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-danger" style={{ width: `${stats.projectsCount > 0 ? (stats.projectsDistribution?.rejete / stats.projectsCount) * 100 : 0}%` }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <div className="card card-premium p-4 h-100">
                    <h5 className="fw-bold mb-3">{t("adminOpinionBreakdownTitle")}</h5>
                    <div className="display-6 fw-bold text-dark text-center mb-3">
                      {stats.votesCount} <span className="small text-muted" style={{ fontSize: '1rem' }}>{t("votesLabel").toLowerCase()}</span>
                    </div>
                    <div className="vote-bar-container" style={{ height: '24px', borderRadius: '12px' }}>
                      <div className="vote-bar-oui" style={{ width: `${totalVotes > 0 ? (yesVotes / totalVotes) * 100 : 50}%` }} title="Oui"></div>
                      <div className="vote-bar-non" style={{ width: `${totalVotes > 0 ? (noVotes / totalVotes) * 100 : 50}%` }} title="Non"></div>
                    </div>
                    <div className="d-flex justify-content-around mt-3 small fw-medium">
                      <span className="text-success"><i className="bi bi-check-circle-fill me-1"></i>Oui / Pour ({yesVotes})</span>
                      <span className="text-danger"><i className="bi bi-dash-circle-fill me-1"></i>Non / Contre ({noVotes})</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2 : GESTION DES CITOYENS */}
          {activeTab === "citizens" && (
            <div className="animate-fade-in card card-premium p-4">
              <h5 className="fw-bold mb-3">{t("adminCitizensAccountsTitle")} ({citizens.length})</h5>
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead className="table-light">
                    <tr className="small text-muted font-heading">
                      <th>{t("adminCitizensTableHeaderName")}</th>
                      <th>{t("adminCitizensTableHeaderEmail")}</th>
                      <th>{t("adminCitizensTableHeaderRegistered")}</th>
                      <th>{t("adminCitizensTableHeaderStatus")}</th>
                      <th className="text-end">{t("adminCitizensTableHeaderAction")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {citizens.map(c => (
                      <tr key={c.id_citoyen} className="small text-secondary">
                        <td><strong className="text-dark">{c.nom}</strong></td>
                        <td>{c.email}</td>
                        <td>{c.date_inscription}</td>
                        <td>
                          <span className={`badge ${c.statut === "actif" ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}`}>
                            {c.statut}
                          </span>
                        </td>
                        <td className="text-end">
                          <button
                            onClick={() => handleToggleUserStatus("citoyen", c.id_citoyen, c.statut)}
                            className={`btn btn-xs rounded-pill px-3 py-1 ${c.statut === "actif" ? "btn-outline-danger" : "btn-outline-success"}`}
                            style={{ fontSize: '0.75rem' }}
                          >
                            {c.statut === "actif" ? t("adminBlockButton") : t("adminActivateButton")}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3 : GESTION DES INSTITUTIONS */}
          {activeTab === "institutions" && (
            <div className="animate-fade-in">
              <div className="row g-4">
                {/* LISTE DES INSTITUTIONS */}
                <div className="col-12 col-lg-7">
                  <div className="card card-premium p-4 h-100">
                    <h5 className="fw-bold mb-3">{t("adminInstitutionsAccountsTitle")} ({institutions.length})</h5>
                    <div className="table-responsive">
                      <table className="table align-middle">
                        <thead className="table-light">
                          <tr className="small text-muted font-heading">
                            <th>{t("adminInstitutionsTableHeaderName")}</th>
                            <th>{t("adminCitizensTableHeaderEmail")}</th>
                            <th>{t("adminInstitutionsTableHeaderType")}</th>
                            <th>{t("adminInstitutionsTableHeaderStatus")}</th>
                            <th className="text-end">{t("adminCitizensTableHeaderAction")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {institutions.map(i => (
                            <tr key={i.id_institution} className="small text-secondary">
                              <td><strong className="text-dark">{i.nom_institution}</strong></td>
                              <td>{i.email}</td>
                              <td>{i.type_institution}</td>
                              <td>
                                <span className={`badge ${i.statut === "actif" ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}`}>
                                  {i.statut}
                                </span>
                              </td>
                              <td className="text-end">
                                <button
                                  onClick={() => handleToggleUserStatus("institution", i.id_institution, i.statut)}
                                  className={`btn btn-xs rounded-pill px-3 py-1 ${i.statut === "actif" ? "btn-outline-danger" : "btn-outline-success"}`}
                                  style={{ fontSize: '0.75rem' }}
                                >
                                  {i.statut === "actif" ? t("adminBlockButton") : t("adminActivateButton")}
                                </button>
                              </td>
                            </tr>
                          ))}
                          {institutions.length === 0 && (
                            <tr>
                              <td colSpan="5" className="text-center py-4 text-muted">{t("institutionNoInstitutions")}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* FORMULAIRE DE CRÉATION */}
                <div className="col-12 col-lg-5">
                  <div className="card card-premium p-4 h-100">
                    <h5 className="fw-bold mb-3"><i className="bi bi-bank text-primary me-2"></i>{t("adminCreateInstitutionTitle")}</h5>
                    <p className="text-secondary small">{t("adminCreateInstitutionDesc")}</p>

                    {instError && (
                      <div className="alert alert-danger py-2 px-3 rounded-3 small mb-3">
                        <i className="bi bi-exclamation-triangle-fill me-1"></i>{instError}
                      </div>
                    )}
                    {instSuccess && (
                      <div className="alert alert-success py-2 px-3 rounded-3 small mb-3">
                        <i className="bi bi-check-circle-fill me-1"></i>{instSuccess}
                      </div>
                    )}

                    <form onSubmit={handleCreateInstitution}>
                      <div className="mb-3">
                        <label className="form-label small fw-semibold text-dark">{t("adminInstitutionNameLabel")}</label>
                        <input
                          type="text"
                          className="form-control form-control-sm bg-light"
                          placeholder="Ex: Mairie de Paris"
                          value={instNom}
                          onChange={(e) => setInstNom(e.target.value)}
                          disabled={instLoading}
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label small fw-semibold text-dark">{t("adminInstitutionEmailLabel")}</label>
                        <input
                          type="email"
                          className="form-control form-control-sm bg-light"
                          placeholder="Ex: contact@paris.fr"
                          value={instEmail}
                          onChange={(e) => setInstEmail(e.target.value)}
                          disabled={instLoading}
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label small fw-semibold text-dark">{t("adminInstitutionPasswordLabel")}</label>
                        <input
                          type={showInstPassword ? "text" : "password"}
                          className="form-control form-control-sm bg-light"
                          placeholder={t("passwordLengthPlaceholder")}
                          value={instPassword}
                          onChange={(e) => setInstPassword(e.target.value)}
                          disabled={instLoading}
                          required
                        />
                        <button
                          type="button"
                          className="btn btn-light btn-sm border text-muted mt-2"
                          onClick={() => setShowInstPassword((value) => !value)}
                          disabled={instLoading}
                          aria-label={showInstPassword ? t("hidePassword") : t("showPassword")}
                          title={showInstPassword ? t("hidePassword") : t("showPassword")}
                        >
                          <i className={`bi ${showInstPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                        </button>
                      </div>
                      <div className="mb-4">
                        <label className="form-label small fw-semibold text-dark">{t("adminInstitutionTypeLabel")}</label>
                        <select
                          className="form-select form-select-sm bg-light"
                          value={instType}
                          onChange={(e) => setInstType(e.target.value)}
                          disabled={instLoading}
                        >
                          <option value="Commune">{t("adminInstitutionTypeOptionCommune")}</option>
                          <option value="Ministère">{t("adminInstitutionTypeOptionMinistry")}</option>
                          <option value="Agence">{t("adminInstitutionTypeOptionAgency")}</option>
                        </select>
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm w-100 rounded-pill py-2" disabled={instLoading}>
                        {instLoading ? t("registering") : t("adminCreateInstitutionButton")}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4 : MODÉRATION DE CONTENUS */}
          {activeTab === "moderation" && (
            <div className="animate-fade-in d-flex flex-column gap-4" style={{ position: "relative", zIndex: 1 }}>
              
              {/* Projets & Decisions Administrateur (Status Override) */}
              <div className="card card-premium p-4">
                <h5 className="fw-bold mb-3"><i className="bi bi-folder text-primary me-2"></i>{t("adminModerationProjectsTitle")}</h5>
                <p className="text-secondary small mb-3">{t("adminModerationProjectsDesc")}</p>
                <div className="table-responsive">
                  <table className="table align-middle table-sm">
                    <thead className="table-light">
                      <tr className="small text-muted font-heading" style={{ fontSize: '0.8rem' }}>
                        <th>{t("institutionProjectTableHeaderTitle")}</th>
                        <th>{t("adminInstitutionsTableHeaderName")}</th>
                        <th>{t("adminCitizensTableHeaderStatus")}</th>
                        <th className="text-end">{t("adminProjectDecisionLabel")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projects.map(p => (
                        <tr key={p.id_projet} className="small text-secondary">
                          <td><strong className="text-dark">{p.titre}</strong></td>
                          <td>{p.nom_institution}</td>
                          <td>
                            <span className={`badge badge-status ${p.statut.toLowerCase()}`}>{p.statut}</span>
                          </td>
                          <td className="text-end">
                            <select
                              value={p.statut}
                              onChange={(e) => handleProjectStatusChange(p.id_projet, e.target.value)}
                              className="form-select form-select-sm d-inline-block w-auto bg-light border"
                              style={{ fontSize: '0.75rem' }}
                            >
                              <option value="en cours">{t("adminProjectStatusOngoing")}</option>
                              <option value="validé">{t("adminProjectStatusValidated")}</option>
                              <option value="rejeté">{t("adminProjectStatusRejected")}</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modération des Idées */}
              <div className="card card-premium p-4">
                <h5 className="fw-bold mb-3"><i className="bi bi-lightbulb text-warning me-2"></i>{t("adminModerationIdeasTitle")}</h5>
                <div className="table-responsive">
                  <table className="table align-middle table-sm">
                    <thead className="table-light">
                      <tr className="small text-muted font-heading" style={{ fontSize: '0.8rem' }}>
                        <th>{t("citizenIdeaTitleLabel")}</th>
                        <th>{t("byAuthor")}</th>
                        <th>{t("linkedTo")}</th>
                        <th>{t("adminCitizensTableHeaderStatus")}</th>
                        <th className="text-end">{t("adminCitizensTableHeaderAction")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ideas.map(idea => (
                        <tr key={idea.id_idee} className="small text-secondary">
                          <td>
                            <strong className="text-dark">{idea.titre}</strong>
                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>{idea.description.slice(0, 60)}...</div>
                          </td>
                          <td>{idea.nom_citoyen}</td>
                          <td>{idea.titre_projet}</td>
                          <td>
                            <span className={`badge badge-status ${idea.statut.toLowerCase()}`}>{idea.statut}</span>
                          </td>
                          <td className="text-end">
                            {idea.statut !== "refusée" && (
                              <button
                                onClick={() => handleModerationCancelIdea(idea.id_idee)}
                                className="btn btn-outline-danger btn-xs py-1 px-2.5 rounded-pill"
                                style={{ fontSize: '0.75rem' }}
                              >
                                {t("institutionIdeaRejectButton")}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modération des Commentaires */}
              <div className="card card-premium p-4">
                <h5 className="fw-bold mb-3"><i className="bi bi-chat-dots text-primary me-2"></i>{t("adminModerationCommentsTitle")}</h5>
                <div className="table-responsive">
                  <table className="table align-middle table-sm">
                    <thead className="table-light">
                      <tr className="small text-muted font-heading" style={{ fontSize: '0.8rem' }}>
                        <th>{t("byAuthor")}</th>
                        <th>{t("adminBroadcastMessageLabel")}</th>
                        <th>{t("institutionProjectTableHeaderDates")}</th>
                        <th className="text-end">{t("adminCitizensTableHeaderAction")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comments.map(comm => (
                        <tr key={comm.id_commentaire} className="small text-secondary">
                          <td><strong className="text-dark">{comm.nom_citoyen}</strong></td>
                          <td className="text-wrap">{comm.contenu}</td>
                          <td>{comm.date_commentaire}</td>
                          <td className="text-end">
                            <button
                              onClick={() => handleModerationDeleteComment(comm.id_commentaire)}
                              className="btn btn-link text-danger p-0 border-0"
                              title={t("adminDeletePermanentLabel")}
                            >
                              <i className="bi bi-trash-fill"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                      {comments.length === 0 && (
                        <tr>
                          <td colSpan="4" className="text-center py-4 text-muted">{t("adminNoCommentsLabel")}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 5 : ANNONCE GLOBALE (BROADCAST) */}
          {activeTab === "broadcast" && (
            <div className="animate-fade-in card card-premium p-4">
              <h5 className="fw-bold mb-3"><i className="bi bi-broadcast text-primary me-2"></i>{t("adminBroadcastTitle")}</h5>
              <p className="text-secondary small">{t("adminBroadcastDesc")}</p>

              {broadcastSuccess && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2.5 rounded-3 mb-3 small">
                  <i className="bi bi-check-circle-fill"></i>
                  <span>{t("adminBroadcastSuccess")}</span>
                </div>
              )}

              <form onSubmit={handleSendBroadcast}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-dark">{t("adminBroadcastTargetLabel")}</label>
                  <select
                    className="form-select bg-light small"
                    value={broadcastTarget}
                    onChange={(e) => setBroadcastTarget(e.target.value)}
                  >
                    <option value="all-citizens">{t("adminBroadcastAllCitizens")}</option>
                    <option value="all-institutions">{t("adminBroadcastAllInstitutions")}</option>
                  </select>
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-semibold text-dark">{t("adminBroadcastMessageLabel")}</label>
                  <textarea
                    rows="4"
                    className="form-control bg-light"
                    placeholder="Saisissez le message d'alerte, de maintenance ou d'annonce administrative..."
                    value={broadcastMsg}
                    onChange={(e) => setBroadcastMsg(e.target.value)}
                    required
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary rounded-pill px-4">
                  <i className="bi bi-megaphone-fill me-1"></i>{t("adminBroadcastButton")}
                </button>
              </form>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

export default AdminDashboard;




