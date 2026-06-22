import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { apiService } from "../services/api";

function AdminDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "dashboard";

  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  // DonnÃ©es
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

  // Formulaire CrÃ©ation Institution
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
      setInstError("Veuillez remplir tous les champs.");
      return;
    }
    setInstError("");
    setInstSuccess("");
    setInstLoading(true);
    try {
      await apiService.registerInstitution(instNom, instEmail, instPassword, instType);
      setInstSuccess("Institution crÃ©Ã©e avec succÃ¨s !");
      setInstNom("");
      setInstEmail("");
      setInstPassword("");
      setInstType("Commune");
      // Recharger les donnÃ©es
      const usersData = await apiService.getUsers();
      setInstitutions(usersData.institutions);
      // Mettre Ã  jour stats
      const statsData = await apiService.getStats();
      setStats(statsData);
      setTimeout(() => setInstSuccess(""), 3000);
    } catch (err) {
      setInstError(err.message || "Erreur lors de la crÃ©ation de l'institution.");
    } finally {
      setInstLoading(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    const userSession = apiService.getCurrentUser();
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

      // 3. Charger les contenus pour la modÃ©ration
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
      // Recharger les donnÃ©es
      loadData();
    } catch (err) {
      alert("Erreur de mise Ã  jour du statut : " + err.message);
    }
  };

  // Supprimer un commentaire
  const handleModerationDeleteComment = async (commentId) => {
    if (!window.confirm("Voulez-vous supprimer ce commentaire ? Cette action est irrÃ©versible.")) return;

    try {
      await apiService.deleteComment(commentId);
      setComments(comments.filter(c => c.id_commentaire !== commentId));
      
      // Mettre Ã  jour stats
      setStats(prev => ({ ...prev, commentsCount: prev.commentsCount - 1 }));
    } catch (err) {
      alert("Erreur de suppression du commentaire : " + err.message);
    }
  };

  // Supprimer/Refuser une idÃ©e
  const handleModerationCancelIdea = async (ideaId) => {
    if (!window.confirm("Voulez-vous refuser dÃ©finitivement cette idÃ©e citoyenne ?")) return;

    try {
      await apiService.updateIdeaStatus(ideaId, "refusÃ©e");
      setIdeas(ideas.map(i => i.id_idee === ideaId ? { ...i, statut: "refusÃ©e" } : i));
    } catch (err) {
      alert("Erreur lors de la modÃ©ration de l'idÃ©e : " + err.message);
    }
  };

  // Modifier statut projet (dÃ©cision institutionnelle/Ã©tatique finale)
  const handleProjectStatusChange = async (projectId, newStatus) => {
    try {
      await apiService.updateProjectStatus(projectId, newStatus);
      setProjects(projects.map(p => p.id_projet === projectId ? { ...p, statut: newStatus } : p));
      
      // Mettre Ã  jour distribution dans stats
      loadData();
    } catch (err) {
      alert("Erreur lors de la modification du statut du projet : " + err.message);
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
        "systÃ¨me",
        destType,
        "all"
      );

      setBroadcastMsg("");
      setBroadcastSuccess(true);
      setTimeout(() => setBroadcastSuccess(false), 3000);
    } catch (err) {
      alert("Erreur lors de la diffusion : " + err.message);
    }
  };

  if (loading || !currentAdmin) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Chargement...</span>
        </div>
      </div>
    );
  }

  // Calcul du taux d'approbation globale des projets
  const yesVotes = stats.votesDistribution?.oui || 0;
  const noVotes = stats.votesDistribution?.non || 0;
  const totalVotes = yesVotes + noVotes;
  const approvalRate = totalVotes > 0 ? ((yesVotes / totalVotes) * 100).toFixed(0) : 0;

  return (
    <div className="container py-4 animate-fade-in fade-in-entry position-relative overflow-hidden">
      
      {/* BANNIÃˆRE ADMIN */}
      <div className="page-header-band mb-4">
        <div>
          <span className="text-uppercase fw-bold font-heading small" style={{ letterSpacing: "1px", opacity: 0.85 }} style={{ letterSpacing: '1px' }}>Panneau de ContrÃ´le</span>
          <h2 className="fw-bold text-white mb-0">Espace Administrateur</h2>
          <p className="small mb-0" style={{ opacity: 0.8 }}>Supervisez les comptes, gÃ©rez la modÃ©ration et surveillez l'activitÃ©.</p>
        </div>
        <div className="mt-3 mt-sm-0 bg-white bg-opacity-20 text-white border border-white border-opacity-25 px-4 py-2 rounded-pill fw-semibold small d-inline-flex align-items-center gap-2">
          <i className="bi bi-shield-lock-fill"></i>
          <span>Mode ModÃ©rateur</span>
        </div>
      </div>

      <div className="dashboard-grid">
        
        {/* MENU LATÃ‰RAL */}
        <div className="sidebar-menu">
          <button
            onClick={() => handleTabChange("dashboard")}
            className={`sidebar-link border-0 text-start ${activeTab === "dashboard" ? "active" : ""}`}
          >
            <i className="bi bi-speedometer2"></i>Vue d'ensemble
          </button>
          <button
            onClick={() => handleTabChange("citizens")}
            className={`sidebar-link border-0 text-start ${activeTab === "citizens" ? "active" : ""}`}
          >
            <i className="bi bi-people-fill"></i>Gestion Citoyens
          </button>
          <button
            onClick={() => handleTabChange("institutions")}
            className={`sidebar-link border-0 text-start ${activeTab === "institutions" ? "active" : ""}`}
          >
            <i className="bi bi-bank2"></i>Gestion Institutions
          </button>
          <button
            onClick={() => handleTabChange("moderation")}
            className={`sidebar-link border-0 text-start ${activeTab === "moderation" ? "active" : ""}`}
          >
            <i className="bi bi-shield-fill-exclamation"></i>ModÃ©ration Contenu
          </button>
          <button
            onClick={() => handleTabChange("broadcast")}
            className={`sidebar-link border-0 text-start ${activeTab === "broadcast" ? "active" : ""}`}
          >
            <i className="bi bi-broadcast"></i>Annonce Globale
          </button>
        </div>

        {/* CONTENU PRINCIPAL */}
        <div className="main-content">
          
          {/* TAB 1 : VUE D'ENSEMBLE */}
          {activeTab === "dashboard" && (
            <div className="animate-fade-in">
              <h4 className="fw-bold mb-4">Statistiques du SystÃ¨me</h4>

              <div className="row g-3 mb-4">
                <div className="col-6 col-md-4">
                  <div className="stat-card">
                    <div className="stat-icon primary">
                      <i className="bi bi-people"></i>
                    </div>
                    <div>
                      <h3 className="fw-bold text-dark mb-0">{stats.citizensCount}</h3>
                      <small className="text-muted small">Citoyens inscrits</small>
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
                      <small className="text-muted small">Institutions</small>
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
                      <small className="text-muted small">Projets publics</small>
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
                      <small className="text-muted small">IdÃ©es proposÃ©es</small>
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
                      <small className="text-muted small">Taux d'approbation</small>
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
                      <small className="text-muted small">Commentaires</small>
                    </div>
                  </div>
                </div>
              </div>

              {/* Analyse graphique simple */}
              <div className="row g-4">
                <div className="col-12 col-md-6">
                  <div className="card card-premium p-4 h-100">
                    <h5 className="fw-bold mb-3">Statuts des Projets</h5>
                    <div className="d-flex flex-column gap-2.5 small text-secondary">
                      <div>
                        <div className="d-flex justify-content-between mb-1">
                          <span>En cours de dÃ©bat</span>
                          <span className="fw-bold text-dark">{stats.projectsDistribution?.en_cours}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-warning" style={{ width: `${stats.projectsCount > 0 ? (stats.projectsDistribution?.en_cours / stats.projectsCount) * 100 : 0}%` }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="d-flex justify-content-between mb-1">
                          <span>ValidÃ©s / AdoptÃ©s</span>
                          <span className="fw-bold text-dark">{stats.projectsDistribution?.valide}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-success" style={{ width: `${stats.projectsCount > 0 ? (stats.projectsDistribution?.valide / stats.projectsCount) * 100 : 0}%` }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="d-flex justify-content-between mb-1">
                          <span>RejetÃ©s / ClÃ´turÃ©s</span>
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
                    <h5 className="fw-bold mb-3">RÃ©partition des Opinions (Votes)</h5>
                    <div className="display-6 fw-bold text-dark text-center mb-3">
                      {stats.votesCount} <span className="small text-muted" style={{ fontSize: '1rem' }}>votes</span>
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
              <h5 className="fw-bold mb-3">Comptes Citoyens ({citizens.length})</h5>
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead className="table-light">
                    <tr className="small text-muted font-heading">
                      <th>Nom</th>
                      <th>Email</th>
                      <th>Inscription</th>
                      <th>Statut</th>
                      <th className="text-end">Action</th>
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
                            {c.statut === "actif" ? "Bloquer" : "Activer"}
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
                    <h5 className="fw-bold mb-3">Comptes Institutions ({institutions.length})</h5>
                    <div className="table-responsive">
                      <table className="table align-middle">
                        <thead className="table-light">
                          <tr className="small text-muted font-heading">
                            <th>Nom de l'Institution</th>
                            <th>Email</th>
                            <th>Type</th>
                            <th>Statut</th>
                            <th className="text-end">Action</th>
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
                                  {i.statut === "actif" ? "Bloquer" : "Activer"}
                                </button>
                              </td>
                            </tr>
                          ))}
                          {institutions.length === 0 && (
                            <tr>
                              <td colSpan="5" className="text-center py-4 text-muted">Aucune institution n'a Ã©tÃ© crÃ©Ã©e.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* FORMULAIRE DE CRÃ‰ATION */}
                <div className="col-12 col-lg-5">
                  <div className="card card-premium p-4 h-100">
                    <h5 className="fw-bold mb-3"><i className="bi bi-bank text-primary me-2"></i>CrÃ©er un compte Institution</h5>
                    <p className="text-secondary small">Seul l'administrateur peut crÃ©er des comptes d'institutions publiques.</p>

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
                        <label className="form-label small fw-semibold text-dark">Nom de l'Institution</label>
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
                        <label className="form-label small fw-semibold text-dark">Adresse Email</label>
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
                        <label className="form-label small fw-semibold text-dark">Mot de passe</label>
                        <input
                          type={showInstPassword ? "text" : "password"}
                          className="form-control form-control-sm bg-light"
                          placeholder="Minimum 6 caractÃ¨res"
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
                          aria-label={showInstPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                          title={showInstPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        >
                          <i className={`bi ${showInstPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                        </button>
                      </div>
                      <div className="mb-4">
                        <label className="form-label small fw-semibold text-dark">Type d'Institution</label>
                        <select
                          className="form-select form-select-sm bg-light"
                          value={instType}
                          onChange={(e) => setInstType(e.target.value)}
                          disabled={instLoading}
                        >
                          <option value="Commune">Commune (Mairie)</option>
                          <option value="MinistÃ¨re">MinistÃ¨re</option>
                          <option value="Agence">Agence Publique / Autre</option>
                        </select>
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm w-100 rounded-pill py-2" disabled={instLoading}>
                        {instLoading ? "CrÃ©ation..." : "Enregistrer l'Institution"}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4 : MODÃ‰RATION DE CONTENUS */}
          {activeTab === "moderation" && (
            <div className="animate-fade-in d-flex flex-column gap-4" style={{ position: "relative", zIndex: 1 }}>
              
              {/* Projets & Decisions Administrateur (Status Override) */}
              <div className="card card-premium p-4">
                <h5 className="fw-bold mb-3">ðŸ“ Arbitrer les Projets Publics</h5>
                <p className="text-secondary small mb-3">En tant qu'administrateur, vous pouvez modifier directement le statut d'un projet pour acter sa validation politique ou son rejet aprÃ¨s consultation.</p>
                <div className="table-responsive">
                  <table className="table align-middle table-sm">
                    <thead className="table-light">
                      <tr className="small text-muted font-heading" style={{ fontSize: '0.8rem' }}>
                        <th>Projet</th>
                        <th>Institution</th>
                        <th>Statut actuel</th>
                        <th className="text-end">Arbitrer / DÃ©cision</th>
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
                              <option value="en cours">En cours de dÃ©bat</option>
                              <option value="validÃ©">ValidÃ© / AdoptÃ©</option>
                              <option value="rejetÃ©">RejetÃ© / ClÃ´turÃ©</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ModÃ©ration des IdÃ©es */}
              <div className="card card-premium p-4">
                <h5 className="fw-bold mb-3">ðŸ’¡ ModÃ©ration des IdÃ©es Citoyennes</h5>
                <div className="table-responsive">
                  <table className="table align-middle table-sm">
                    <thead className="table-light">
                      <tr className="small text-muted font-heading" style={{ fontSize: '0.8rem' }}>
                        <th>IdÃ©e</th>
                        <th>Auteur</th>
                        <th>RattachÃ©e Ã </th>
                        <th>Statut</th>
                        <th className="text-end">Action</th>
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
                            {idea.statut !== "refusÃ©e" && (
                              <button
                                onClick={() => handleModerationCancelIdea(idea.id_idee)}
                                className="btn btn-outline-danger btn-xs py-1 px-2.5 rounded-pill"
                                style={{ fontSize: '0.75rem' }}
                              >
                                Refuser
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ModÃ©ration des Commentaires */}
              <div className="card card-premium p-4">
                <h5 className="fw-bold mb-3">ðŸ’¬ ModÃ©ration des Commentaires</h5>
                <div className="table-responsive">
                  <table className="table align-middle table-sm">
                    <thead className="table-light">
                      <tr className="small text-muted font-heading" style={{ fontSize: '0.8rem' }}>
                        <th>Auteur</th>
                        <th>Contenu du message</th>
                        <th>Date</th>
                        <th className="text-end">Action</th>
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
                              title="Supprimer dÃ©finitivement"
                            >
                              <i className="bi bi-trash-fill"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                      {comments.length === 0 && (
                        <tr>
                          <td colSpan="4" className="text-center py-4 text-muted">Aucun commentaire sur la plateforme.</td>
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
              <h5 className="fw-bold mb-3"><i className="bi bi-broadcast text-primary me-2"></i>Diffuser une annonce systÃ¨me</h5>
              <p className="text-secondary small">Envoyez une notification importante Ã  l'ensemble des comptes de la plateforme.</p>

              {broadcastSuccess && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2.5 rounded-3 mb-3 small">
                  <i className="bi bi-check-circle-fill"></i>
                  <span>Message diffusÃ© avec succÃ¨s aux utilisateurs !</span>
                </div>
              )}

              <form onSubmit={handleSendBroadcast}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-dark">Cible de diffusion</label>
                  <select
                    className="form-select bg-light small"
                    value={broadcastTarget}
                    onChange={(e) => setBroadcastTarget(e.target.value)}
                  >
                    <option value="all-citizens">Tous les citoyens (Global)</option>
                    <option value="all-institutions">Toutes les institutions (Global)</option>
                  </select>
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-semibold text-dark">Message Ã  diffuser</label>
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
                  <i className="bi bi-megaphone-fill me-1"></i>Diffuser l'annonce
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




