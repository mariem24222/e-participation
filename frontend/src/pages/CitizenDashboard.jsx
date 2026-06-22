import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { apiService } from "../services/api";

function CitizenDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "dashboard";

  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  
  // (Statistiques supprimées volontairement)
  
  // Propositions
  const [myIdeas, setMyIdeas] = useState([]);
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [ideaSuccess, setIdeaSuccess] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState([]);

  const loadData = async () => {
    setLoading(true);
    const userSession = apiService.getCurrentUser();
    if (!userSession || userSession.role !== "citoyen") {
      navigate("/login");
      return;
    }
    setCurrentUser(userSession.user);

    try {
      // 1. Charger tous les projets
      const allProjects = await apiService.getProjects();
      setProjects(allProjects);

      // 2. Charger mes idées
      const citizenId = userSession.user.id;

      // 3. Charger mes idées
      const allIdeas = await apiService.getIdeas();
      const citizenIdeas = allIdeas.filter(i => i.citoyen_id === citizenId);
      setMyIdeas(citizenIdeas);

      // 4. Charger mes notifications
      const myNotifs = await apiService.getNotifications("citoyen", citizenId);
      setNotifications(myNotifs);

    } catch (err) {
      console.error("Erreur de chargement du dashboard citoyen", err);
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

  // Soumettre une idée
  const handleIdeaSubmit = async (e) => {
    e.preventDefault();
    if (!ideaTitle.trim() || !ideaDescription.trim()) return;

    try {
      await apiService.createIdea(
        ideaTitle,
        ideaDescription,
        currentUser.id,
        selectedProjectId ? Number(selectedProjectId) : null
      );

      setIdeaTitle("");
      setIdeaDescription("");
      setSelectedProjectId("");
      setIdeaSuccess(true);

      // Recharger les idées
      const allIdeas = await apiService.getIdeas();
      const citizenIdeas = allIdeas.filter(i => i.citoyen_id === currentUser.id);
      setMyIdeas(citizenIdeas);

    } catch (err) {
      alert("Erreur lors de la création de l'idée : " + err.message);
    }
  };

  // Gérer les notifications
  const handleMarkAsRead = async (notifId) => {
    try {
      await apiService.markNotificationRead(notifId);
      setNotifications(
        notifications.map(n => n.id_notification === notifId ? { ...n, lu: "oui" } : n)
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiService.markAllNotificationsRead("citoyen", currentUser.id);
      setNotifications(notifications.map(n => ({ ...n, lu: "oui" })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNotification = async (notifId) => {
    try {
      await apiService.deleteNotification(notifId);
      setNotifications(notifications.filter(n => n.id_notification !== notifId));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || !currentUser) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Chargement...</span>
        </div>
      </div>
    );
  }

  const unreadNotifications = notifications.filter(n => n.lu === "non").length;

  return (
    <div className="container py-4 animate-fade-in fade-in-entry position-relative overflow-hidden">
      <div className="position-absolute bg-primary opacity-10 rounded-circle" style={{ width: "400px", height: "400px", top: "-100px", right: "-100px", zIndex: -1 }}></div>
      <div className="position-absolute bg-secondary opacity-10 rounded-circle" style={{ width: "300px", height: "300px", bottom: "-50px", left: "-50px", zIndex: -1 }}></div>
      
      {/* HEADER DE BIENVENUE */}
      <div className="dashboard-header-banner">
        <div>
          <span className="text-uppercase text-primary fw-bold font-heading small" style={{ letterSpacing: '1px' }}>Espace Citoyen</span>
          <h2 className="fw-bold text-dark mb-0">Bonjour, {currentUser.nom} !</h2>
          <p className="text-secondary small mb-0">Donnez votre avis et contribuez à l'amélioration de votre ville.</p>
        </div>
          <div className="mt-3 mt-sm-0 bg-primary-subtle text-primary px-3 py-2 rounded-pill fw-semibold small d-inline-flex align-items-center gap-2">
          <i className="bi bi-patch-check-fill"></i>
          <span>Citoyen Engagé</span>
        </div>
      </div>

      <div className="dashboard-grid">
        
        {/* MENU LATÃ‰RAL */}
        <div className="sidebar-menu">
          <button
            onClick={() => handleTabChange("dashboard")}
            className={`sidebar-link border-0 text-start ${activeTab === "dashboard" ? "active" : ""}`}
          >
            <i className="bi bi-grid-fill"></i>Tableau de bord
          </button>
            <button
            onClick={() => handleTabChange("ideas")}
            className={`sidebar-link border-0 text-start ${activeTab === "ideas" ? "active" : ""}`}
          >
            <i className="bi bi-lightbulb-fill"></i>Proposer une idée
          </button>
          <button
            onClick={() => handleTabChange("notifications")}
            className={`sidebar-link border-0 text-start ${activeTab === "notifications" ? "active" : ""}`}
          >
            <i className="bi bi-bell-fill"></i>
            <span>Notifications</span>
            {unreadNotifications > 0 && (
              <span className="badge bg-danger rounded-pill ms-auto">{unreadNotifications}</span>
            )}
          </button>
          <button
            onClick={() => handleTabChange("profile")}
            className={`sidebar-link border-0 text-start ${activeTab === "profile" ? "active" : ""}`}
          >
            <i className="bi bi-person-badge-fill"></i>Mon Profil
          </button>
        </div>

        {/* CONTENU PRINCIPAL */}
        <div className="main-content">
          
          {/* TAB 1 : TABLEAU DE BORD */}
          {activeTab === "dashboard" && (
            <div className="animate-fade-in">
                  {/* Statistiques supprimées — affichage simplifié de l'activité */}

              {/* Récents messages ou actus */}
              <div className="card card-premium p-4 mb-4">
                <h5 className="fw-bold mb-3">Dernière activité</h5>
                {myIdeas.length > 0 ? (
                  <div className="list-group list-group-flush">
                    {myIdeas.slice(0, 3).map(idea => (
                      <div className="list-group-item px-0 py-3" key={idea.id_idee}>
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <h6 className="fw-semibold mb-0 text-dark">{idea.titre}</h6>
                          <span className={`badge badge-status ${idea.statut.toLowerCase()}`}>{idea.statut}</span>
                        </div>
                        <p className="text-secondary small mb-1">{idea.description.slice(0, 100)}...</p>
                          <small className="text-muted"><i className="bi bi-calendar-check me-1"></i>Publié le {idea.date_creation}</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted text-center py-4 small mb-0">
                    Vous n'avez pas encore proposé d'idées. Rendez-vous dans l'onglet <strong>Proposer une idée</strong> pour commencer !
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2 : PROPOSER UNE IDÃ‰E */}
          {activeTab === "ideas" && (
            <div className="animate-fade-in">
              <div className="card card-premium p-4 mb-4">
                <h5 className="fw-bold mb-3"><i className="bi bi-lightbulb text-primary me-2"></i>Soumettre une proposition</h5>
                <p className="text-muted small">Faites part d'une idée novatrice pour votre ville. Elle sera examinée par les institutions publiques.</p>
                
                {ideaSuccess && (
                  <div className="alert alert-success d-flex align-items-center gap-2 py-2.5 rounded-3 mb-3 small">
                    <i className="bi bi-check-circle-fill"></i>
                    <span>Votre idée a été soumise avec succès ! Elle est en attente de validation.</span>
                  </div>
                )}

                <form onSubmit={handleIdeaSubmit}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">Titre de l'idée</label>
                    <input
                      type="text"
                      className="form-control bg-light"
                      placeholder="Ex: Mettre à disposition des composteurs de quartier"
                      value={ideaTitle}
                      onChange={(e) => setIdeaTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">Rattacher à un projet (Optionnel)</label>
                    <select
                      className="form-select bg-light small"
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                    >
                      <option value="">-- Aucun projet en particulier (Idée générale) --</option>
                      {projects.map(p => (
                        <option value={p.id_projet} key={p.id_projet}>
                          {p.titre} ({p.nom_institution})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-4">
                    <label className="form-label small fw-semibold text-dark">Description détaillée</label>
                    <textarea
                      rows="4"
                      className="form-control bg-light"
                      placeholder="Expliquez en détail votre idée, sa mise en œuvre proposée, et les avantages pour les citoyens..."
                      value={ideaDescription}
                      onChange={(e) => setIdeaDescription(e.target.value)}
                      required
                    ></textarea>
                  </div>

                  <button type="submit" className="btn btn-primary rounded-pill px-4">
                    <i className="bi bi-send me-1"></i>Soumettre l'idée
                  </button>
                </form>
              </div>

              {/* LISTE DES IDÉES CITOYENNES SOU} */}
              <div className="card card-premium p-4">
                <h5 className="fw-bold mb-3">Mes propositions ({myIdeas.length})</h5>
                <div className="d-flex flex-column gap-3">
                  {myIdeas.map(idea => (
                    <div className="p-3 rounded-3 border" style={{ background: "rgba(92,60,252,0.02)", borderColor: "rgba(226,232,240,0.7)", transition: "all 0.2s ease" }} key={idea.id_idee}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="small text-muted font-heading fw-medium">
                          <i className="bi bi-bookmark-fill me-1"></i>
                          Projet : {idea.titre_projet}
                        </span>
                        <span className={`badge badge-status ${idea.statut.toLowerCase()}`}>{idea.statut}</span>
                      </div>
                      <h6 className="fw-bold text-dark">{idea.titre}</h6>
                      <p className="text-secondary small mb-2">{idea.description}</p>
                      <div className="small text-muted">Soumis le {idea.date_creation}</div>
                    </div>
                  ))}

                  {myIdeas.length === 0 && (
                    <p className="text-muted text-center py-4 mb-0 small">Vous n'avez soumis aucune proposition d'idée.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3 : NOTIFICATIONS */}
          {activeTab === "notifications" && (
            <div className="animate-fade-in">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold mb-0">Mes Notifications</h4>
                {notifications.length > 0 && (
                  <button onClick={handleMarkAllRead} className="btn btn-light btn-sm rounded-pill border">
                    Tout marquer comme lu
                  </button>
                )}
              </div>

              <div className="d-flex flex-column">
                {notifications.map(notif => (
                  <div key={notif.id_notification} className={`notification-item ${notif.lu === "non" ? "unread" : ""}`}>
                    <div className="mt-1">
                      {notif.type === "projet" && (
                        <div className="bg-primary text-white rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                          <i className="bi bi-building small"></i>
                        </div>
                      )}
                      {(notif.type === "idée" || notif.type === "idee") && (
                        <div className="bg-warning text-white rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                          <i className="bi bi-lightbulb small"></i>
                        </div>
                      )}
                      {(notif.type === "système" || notif.type === "systeme") && (
                        <div className="bg-danger text-white rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                          <i className="bi bi-shield-exclamation small"></i>
                        </div>
                      )}
                    </div>

                    <div className="flex-grow-1 text-start">
                      <p className="text-dark mb-1 small">{notif.message}</p>
                      <small className="text-muted font-heading" style={{ fontSize: '0.75rem' }}>
                        {notif.date_envoi}
                      </small>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      {notif.lu === "non" && (
                        <button
                          onClick={() => handleMarkAsRead(notif.id_notification)}
                          className="btn btn-link text-primary p-0 border-0 text-decoration-none font-heading fw-bold"
                          style={{ fontSize: '0.75rem' }}
                        >
                          Marquer lu
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteNotification(notif.id_notification)}
                        className="btn btn-link text-danger p-0 border-0"
                        title="Supprimer la notification"
                      >
                        <i className="bi bi-x-lg" style={{ fontSize: '0.8rem' }}></i>
                      </button>
                    </div>
                  </div>
                ))}

                {notifications.length === 0 && (
                  <div className="text-center py-5 card card-premium">
                    <i className="bi bi-bell-slash fs-1 text-muted mb-3 d-block"></i>
                    <h6 className="fw-bold text-dark">Aucune notification</h6>
                    <p className="text-secondary small mb-0">Vous recevrez des alertes quand des projets ou idées seront mis à jour.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4 : PROFIL */}
          {activeTab === "profile" && (
            <div className="animate-fade-in card card-premium p-4">
              <h5 className="fw-bold mb-4"><i className="bi bi-person-lines-fill text-primary me-2"></i>Détails de mon compte</h5>
              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <div className="p-3 rounded-3 border" style={{ background: "rgba(92,60,252,0.02)", borderColor: "rgba(226,232,240,0.7)", transition: "all 0.2s ease" }}>
                    <small className="text-muted d-block">Nom d'affichage</small>
                    <strong className="text-dark">{currentUser.nom}</strong>
                  </div>
                </div>
                <div className="col-12 col-sm-6">
                  <div className="p-3 rounded-3 border" style={{ background: "rgba(92,60,252,0.02)", borderColor: "rgba(226,232,240,0.7)", transition: "all 0.2s ease" }}>
                    <small className="text-muted d-block">Type de compte</small>
                    <strong className="text-dark text-capitalize">Citoyen</strong>
                  </div>
                </div>
                <div className="col-12 col-sm-6">
                  <div className="p-3 rounded-3 border" style={{ background: "rgba(92,60,252,0.02)", borderColor: "rgba(226,232,240,0.7)", transition: "all 0.2s ease" }}>
                    <small className="text-muted d-block">Adresse e-mail</small>
                    <strong className="text-dark">{currentUser.email}</strong>
                  </div>
                </div>
                <div className="col-12 col-sm-6">
                  <div className="p-3 rounded-3 border" style={{ background: "rgba(92,60,252,0.02)", borderColor: "rgba(226,232,240,0.7)", transition: "all 0.2s ease" }}>
                    <small className="text-muted d-block">Status du compte</small>
                    <strong className="text-success"><i className="bi bi-check-circle-fill me-1"></i>Actif</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

export default CitizenDashboard;

