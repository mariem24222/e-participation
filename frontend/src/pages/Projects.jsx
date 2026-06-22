import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { apiService } from "../services/api";
import ProjectCard from "../components/ProjectCard";

function Projects() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [votes, setVotes] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtres
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // DÃ©tails projet sÃ©lectionnÃ©
  const [selectedProject, setSelectedProject] = useState(null);
  const [userVote, setUserVote] = useState(null); // "oui", "non" ou null
  const [userRating, setUserRating] = useState(0); // 1-5 ou 0
  const [newComment, setNewComment] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // Charger les donnÃ©es initiales
  const loadData = async () => {
    setLoading(true);
    try {
      const allProjects = await apiService.getProjects();
      setProjects(allProjects);
      
      const allVotes = await apiService.getVotes();
      setVotes(allVotes);

      const allEvals = await apiService.getEvaluations();
      setEvaluations(allEvals);

      const allComments = await apiService.getComments();
      setComments(allComments);

      const user = apiService.getCurrentUser();
      setCurrentUser(user);

      // VÃ©rifier si un ID est passÃ© en paramÃ¨tre d'URL (?id=...)
      const projId = searchParams.get("id");
      if (projId && allProjects.length > 0) {
        const found = allProjects.find(p => p.id_projet === Number(projId));
        if (found) {
          handleSelectProject(found, allVotes, allEvals, user);
        }
      }
    } catch (err) {
      console.error("Erreur de chargement des donnÃ©es des projets", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchParams]);

  // Filtrer les projets localement
  useEffect(() => {
    let result = [...projects];

    if (searchQuery) {
      result = result.filter(
        p => p.titre.toLowerCase().includes(searchQuery.toLowerCase()) || 
             p.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (typeFilter !== "all") {
      result = result.filter(p => p.type.toLowerCase() === typeFilter.toLowerCase());
    }

    if (statusFilter !== "all") {
      result = result.filter(p => p.statut.toLowerCase() === statusFilter.toLowerCase());
    }

    setFilteredProjects(result);
  }, [projects, searchQuery, typeFilter, statusFilter]);

  const handleSelectProject = (project, currentVotes = votes, currentEvals = evaluations, user = currentUser) => {
    setSelectedProject(project);
    
    // DÃ©terminer le vote existant du citoyen
    if (user && user.role === "citoyen") {
      const existVote = currentVotes.find(
        v => v.citoyen_id === user.user.id && v.projet_id === project.id_projet
      );
      setUserVote(existVote ? existVote.valeur_vote : null);

      const existEval = currentEvals.find(
        e => e.citoyen_id === user.user.id && e.projet_id === project.id_projet
      );
      setUserRating(existEval ? existEval.note : 0);
    } else {
      setUserVote(null);
      setUserRating(0);
    }

    // Mettre Ã  jour l'URL avec l'ID du projet
    setSearchParams({ id: project.id_projet });
  };

  const handleCloseDetails = () => {
    setSelectedProject(null);
    setUserVote(null);
    setUserRating(0);
    setNewComment("");
    setSearchParams({});
  };

  // Voter (Oui / Non)
  const handleVote = async (value) => {
    if (!currentUser || currentUser.role !== "citoyen") {
      alert("Vous devez Ãªtre connectÃ© en tant que Citoyen pour pouvoir voter.");
      return;
    }

    try {
      await apiService.castVote(currentUser.user.id, "project", selectedProject.id_projet, value);
      setUserVote(value);
      
      // Recharger uniquement les votes
      const allVotes = await apiService.getVotes();
      setVotes(allVotes);
    } catch (err) {
      alert("Erreur lors du vote : " + err.message);
    }
  };

  // Ã‰valuer (1-5 Ã‰toiles)
  const handleRating = async (rating) => {
    if (!currentUser || currentUser.role !== "citoyen") {
      alert("Vous devez Ãªtre connectÃ© en tant que Citoyen pour donner une Ã©valuation.");
      return;
    }

    try {
      await apiService.createEvaluation(rating, currentUser.user.id, selectedProject.id_projet);
      setUserRating(rating);
      
      // Recharger uniquement les Ã©valuations
      const allEvals = await apiService.getEvaluations();
      setEvaluations(allEvals);
    } catch (err) {
      alert("Erreur lors de l'Ã©valuation : " + err.message);
    }
  };

  // Publier un commentaire
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    if (!currentUser || currentUser.role !== "citoyen") {
      alert("Vous devez Ãªtre connectÃ© en tant que Citoyen pour ajouter un commentaire.");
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
      alert("Erreur lors de l'ajout du commentaire : " + err.message);
    }
  };

  // Supprimer un commentaire (auteur ou admin)
  const handleCommentDelete = async (commentId) => {
    if (!window.confirm("Voulez-vous supprimer ce commentaire ?")) return;

    try {
      await apiService.deleteComment(commentId);
      setComments(comments.filter(c => c.id_commentaire !== commentId));
    } catch (err) {
      alert("Erreur lors de la suppression : " + err.message);
    }
  };

  // Calculer les statistiques du projet sÃ©lectionnÃ©
  const getSelectedProjectStats = () => {
    if (!selectedProject) return { yesPercent: 0, noPercent: 0, total: 0, average: 0 };
    
    const projVotes = votes.filter(v => v.projet_id === selectedProject.id_projet);
    const yes = projVotes.filter(v => v.valeur_vote === "oui").length;
    const total = projVotes.length;
    const yesPercent = total > 0 ? Math.round((yes / total) * 100) : 0;
    const noPercent = total > 0 ? 100 - yesPercent : 0;

    const projEvals = evaluations.filter(e => e.projet_id === selectedProject.id_projet);
    const average = projEvals.length > 0 
      ? (projEvals.reduce((acc, curr) => acc + curr.note, 0) / projEvals.length).toFixed(1)
      : 0;

    return { yesPercent, noPercent, total, average };
  };

  const { yesPercent, noPercent, total: totalVotes, average: averageRating } = getSelectedProjectStats();

  return (
    <div className="container py-5 animate-fade-in fade-in-entry">
      
      {/* AFFICHAGE EN CAS DE PROJET SÃ‰LECTIONNÃ‰ (DÃ‰TAILS COMPLETS) */}
      {selectedProject ? (
        <div className="row g-4">
          
          {/* COLONNE GAUCHE : INFOS PROJET */}
          <div className="col-12 col-lg-8">
            <div className="card card-premium p-4 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <button onClick={handleCloseDetails} className="btn btn-light btn-sm rounded-pill border">
                  <i className="bi bi-arrow-left me-1"></i>Retour au catalogue
                </button>
                <span className={`badge badge-status ${selectedProject.statut.toLowerCase()}`}>
                  {selectedProject.statut}
                </span>
              </div>

              <h2 className="fw-bold text-dark mb-2">{selectedProject.titre}</h2>
              
              <div className="d-flex flex-wrap gap-3 text-muted small mb-4">
                <span><i className="bi bi-bank me-1"></i>{selectedProject.nom_institution}</span>
                <span><i className="bi bi-tag me-1"></i>Type : <strong>{selectedProject.type}</strong></span>
                <span><i className="bi bi-calendar-event me-1"></i>Du {selectedProject.date_debut} au {selectedProject.date_fin}</span>
              </div>

              <h5 className="fw-bold text-dark mb-3">Description du projet</h5>
              <p className="text-secondary leading-relaxed mb-0" style={{ whiteSpace: "pre-line" }}>
                {selectedProject.description}
              </p>
            </div>

            {/* SECTION ZONE DE COMMENTAIRES */}
            <div className="card card-premium p-4">
              <h5 className="fw-bold text-dark mb-4">
                ðŸ’¬ Discussions Citoyennes ({comments.filter(c => c.projet_id === selectedProject.id_projet).length})
              </h5>

              {/* Formulaire de commentaire */}
              {currentUser && currentUser.role === "citoyen" ? (
                <form onSubmit={handleCommentSubmit} className="mb-4">
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">Votre commentaire</label>
                    <textarea
                      rows="3"
                      className="form-control bg-light"
                      placeholder="Donnez votre avis constructif sur ce projet..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm rounded-pill px-4">
                    Publier le commentaire
                  </button>
                </form>
              ) : (
                <div className="alert bg-light border p-3 text-center rounded-3 mb-4 small">
                  <i className="bi bi-info-circle text-primary me-2"></i>
                  Pour participer au dÃ©bat, veuillez vous <Link to="/login" className="fw-bold">connecter en tant que Citoyen</Link>.
                </div>
              )}

              {/* Liste des commentaires */}
              <div className="d-flex flex-column gap-3">
                {comments
                  .filter(c => c.projet_id === selectedProject.id_projet)
                  .map(comm => (
                    <div className="p-3 rounded-3 border position-relative" style={{ background: "rgba(92,60,252,0.02)", borderColor: "rgba(226,232,240,0.7)" }} key={comm.id_commentaire}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <div>
                          <strong className="text-dark me-2">{comm.nom_citoyen}</strong>
                          <span className="small text-muted">{comm.date_commentaire}</span>
                        </div>
                        {currentUser && (currentUser.role === "admin" || (currentUser.role === "citoyen" && currentUser.user.id === comm.citoyen_id)) && (
                          <button
                            onClick={() => handleCommentDelete(comm.id_commentaire)}
                            className="btn btn-link text-danger p-0 border-0"
                            title="Supprimer le commentaire"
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
                
                {comments.filter(c => c.projet_id === selectedProject.id_projet).length === 0 && (
                  <p className="text-center text-muted small py-4 mb-0">
                    Aucun commentaire pour le moment. Soyez le premier Ã  donner votre avis !
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* COLONNE DROITE : VOTES & Ã‰VALUATION */}
          <div className="col-12 col-lg-4">
            
            {/* CARTE VOTES */}
            <div className="card card-premium p-4 mb-4 text-center">
              <h5 className="fw-bold text-dark mb-3">ðŸ“Š Consultation</h5>
              <div className="display-6 fw-extrabold text-primary mb-1">{totalVotes}</div>
              <p className="text-muted small mb-4">votes exprimÃ©s au total</p>

              {/* Barre de rÃ©partition */}
              <div className="mb-4 text-start">
                <div className="d-flex justify-content-between small fw-medium mb-1">
                  <span className="text-success"><i className="bi bi-check-circle-fill me-1"></i>Pour ({yesPercent}%)</span>
                  <span className="text-danger"><i className="bi bi-dash-circle-fill me-1"></i>Contre ({noPercent}%)</span>
                </div>
                <div className="vote-bar-container" style={{ height: "14px", borderRadius: "7px" }}>
                  <div className="vote-bar-oui" style={{ width: `${yesPercent}%` }}></div>
                  <div className="vote-bar-non" style={{ width: `${noPercent}%` }}></div>
                </div>
              </div>

              {/* Action Voter */}
              {selectedProject.statut.toLowerCase() === "en cours" ? (
                currentUser && currentUser.role === "citoyen" ? (
                  <div className="border-top pt-4">
                    <h6 className="fw-semibold text-dark mb-3">Votre Vote</h6>
                    <div className="d-flex gap-2">
                      <button
                        onClick={() => handleVote("oui")}
                        className={`btn w-50 rounded-pill ${userVote === "oui" ? "btn-success" : "btn-outline-success"}`}
                      >
                        <i className="bi bi-hand-thumbs-up-fill me-2"></i>Pour (Oui)
                      </button>
                      <button
                        onClick={() => handleVote("non")}
                        className={`btn w-50 rounded-pill ${userVote === "non" ? "btn-danger" : "btn-outline-danger"}`}
                      >
                        <i className="bi bi-hand-thumbs-down-fill me-2"></i>Contre
                      </button>
                    </div>
                    {userVote && (
                      <p className="text-muted small mt-2 mb-0">
                        Vous avez votÃ© <strong>{userVote === "oui" ? "POUR" : "CONTRE"}</strong>. Vous pouvez modifier votre choix Ã  tout moment.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="border-top pt-3 text-muted small">
                    Connectez-vous en tant que citoyen pour participer au vote.
                  </div>
                )
              ) : (
                <div className="border-top pt-3 text-danger fw-bold small">
                  Le vote est clÃ´turÃ© pour ce projet.
                </div>
              )}
            </div>

            {/* CARTE Ã‰VALUATION */}
            <div className="card card-premium p-4 mb-4 text-center">
              <h5 className="fw-bold text-dark mb-2">â­ Ã‰valuation</h5>
              <div className="display-5 fw-extrabold text-warning mb-1">
                {averageRating > 0 ? averageRating : "-"}
              </div>
              <p className="text-muted small mb-4">Moyenne de satisfaction / 5</p>

              {/* Action notation */}
              {currentUser && currentUser.role === "citoyen" ? (
                <div className="border-top pt-3">
                  <h6 className="fw-semibold text-dark mb-2">Votre note</h6>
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
                    {userRating > 0 ? `Vous avez attribuÃ© la note de ${userRating}/5.` : "Cliquez sur une Ã©toile pour noter."}
                  </p>
                </div>
              ) : (
                <div className="border-top pt-2 text-muted small">
                  Connectez-vous en tant que citoyen pour Ã©valuer le projet.
                </div>
              )}
            </div>

          </div>

        </div>
      ) : (
        
        // CATALOGUE GÃ‰NÃ‰RAL DE TOUS LES PROJETS
        <>
          {/* GRADIENT HEADER */}
          <div className="page-header-band mb-4">
            <div className="row align-items-center g-3" style={{ position: "relative", zIndex: 1 }}>
              <div className="col-12 col-md-7">
                <span className="badge bg-white text-primary rounded-pill px-3 py-2 fw-semibold mb-2 d-inline-block" style={{ fontSize: "0.78rem", opacity: 0.9 }}>
                  <i className="bi bi-compass me-2"></i>Catalogue Public
                </span>
                <h2 className="fw-bold text-white mb-1" style={{ letterSpacing: "-0.5px" }}>Projets Publics</h2>
                <p className="mb-0 text-white" style={{ opacity: 0.82 }}>Consultez, votez et proposez des avis sur les chantiers en cours.</p>
              </div>
              <div className="col-12 col-md-5">
                <div className="input-group shadow-sm" style={{ borderRadius: "12px", overflow: "hidden" }}>
                  <span className="input-group-text bg-white border-end-0 text-muted">
                    <i className="bi bi-search"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0"
                    placeholder="Rechercher par titre, mot-clé..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ borderRadius: "0 12px 12px 0" }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4">
            
            {/* COLONNE FILTRES (GAUCHE) */}
            <div className="col-12 col-md-4 col-lg-3">
              <div className="card card-premium p-4">
                <h6 className="fw-bold text-dark mb-3"><i className="bi bi-funnel-fill text-primary me-2"></i>Filtres de recherche</h6>
                
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-dark">Type de Projet</label>
                  <select 
                    className="form-select bg-light small" 
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                  >
                    <option value="all">Tous les types</option>
                    <option value="projet">Projets d'Infrastructures</option>
                    <option value="consultation">Consultations Citoyennes</option>
                    <option value="rÃ©forme">RÃ©formes & Budgets</option>
                  </select>
                </div>

                <div className="mb-0">
                  <label className="form-label small fw-semibold text-dark">Statut</label>
                  <select 
                    className="form-select bg-light small"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="en cours">En cours de dÃ©bat</option>
                    <option value="validÃ©">ValidÃ© / AdoptÃ©</option>
                    <option value="rejetÃ©">RejetÃ© / ClÃ´turÃ©</option>
                  </select>
                </div>
              </div>
            </div>

            {/* COLONNE GRILLE DES PROJETS (DROITE) */}
            <div className="col-12 col-md-8 col-lg-9">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Chargement...</span>
                  </div>
                  <p className="text-muted mt-2 small">Chargement du catalogue...</p>
                </div>
              ) : (
                <>
                  <div className="row g-4">
                    {filteredProjects.map(proj => (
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
                    <div className="text-center py-5 bg-white rounded-3 border">
                      <i className="bi bi-file-earmark-x fs-1 text-muted mb-3 d-block"></i>
                      <h5 className="fw-bold text-dark">Aucun projet trouvÃ©</h5>
                      <p className="text-secondary small mb-0">Essayez de modifier vos critÃ¨res de recherche ou vos filtres.</p>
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


