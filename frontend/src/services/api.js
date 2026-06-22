import axios from "axios";

// Configuration par défaut dans le localStorage
const getConfig = () => {
  const mode = localStorage.getItem("epart_mode") || "api";
  const apiUrl = localStorage.getItem("epart_api_url") || "http://localhost:8080/api";
  return { mode, apiUrl };
};

const unwrapPage = (data) => Array.isArray(data) ? data : (data?.content || []);

const statusFromBackend = (status) => ({
  EN_COURS: "en cours",
  VALIDE: "validé",
  REJETE: "rejeté",
  EN_ATTENTE: "en attente",
  ACCEPTEE: "acceptée",
  REFUSEE: "refusée",
})[status] || status;

const projectStatusToBackend = (status) => ({
  "en cours": "EN_COURS",
  "validé": "VALIDE",
  "rejeté": "REJETE",
})[status] || status;

const voteToBackend = (value) => ({
  oui: "OUI",
  non: "NON",
})[value] || value;

const voteFromBackend = (value) => ({
  OUI: "oui",
  NON: "non",
})[value] || value;

const normalizeStatus = (status) => {
  const value = statusFromBackend(status) || status || "";
  return value
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
};

const normalizeProject = (project) => ({
  ...project,
  id_projet: project.id,
  statut: statusFromBackend(project.status),
  date_debut: project.dateDebut,
  date_fin: project.dateFin,
  institution_id: project.institutionId,
  nom_institution: project.institutionNom,
});

const normalizeIdea = (idea) => ({
  ...idea,
  id_idee: idea.id,
  statut: statusFromBackend(idea.status),
  citoyen_id: idea.citoyenId,
  nom_citoyen: idea.citoyenNom,
  projet_id: idea.projectId,
  titre_projet: idea.projectTitre,
  date_creation: idea.createdAt?.split("T")[0],
});

const normalizeVote = (vote) => ({
  ...vote,
  id_vote: vote.id,
  projet_id: vote.projectId,
  citoyen_id: vote.citoyenId,
  nom_citoyen: vote.citoyenNom,
  valeur_vote: voteFromBackend(vote.voteValue),
});

const normalizeComment = (comment) => ({
  ...comment,
  id_commentaire: comment.id,
  projet_id: comment.projectId,
  citoyen_id: comment.citoyenId,
  nom_citoyen: comment.citoyenNom,
  date_commentaire: comment.createdAt?.split("T")[0],
});

const normalizeEvaluation = (evaluation) => ({
  ...evaluation,
  id_evaluation: evaluation.id,
  projet_id: evaluation.projectId,
  citoyen_id: evaluation.citoyenId,
  nom_citoyen: evaluation.citoyenNom,
});

const notificationTypeFromBackend = (type) => ({
  PROJET: "projet",
  SYSTEME: "système",
  IDEE: "idée",
  IDE: "idée",
})[type] || (typeof type === "string" ? type.toLowerCase() : type);

const normalizeNotification = (notification) => ({
  ...notification,
  id_notification: notification.id,
  type: notificationTypeFromBackend(notification.type),
  lu: notification.isRead ? "oui" : "non",
  date_envoi: notification.createdAt?.split("T")[0],
});

const normalizeLogin = (data) => {
  const role = data.role?.toLowerCase();
  const entityId = data.entityId ?? data.id;
  return {
    ...data,
    user: {
      id: entityId,
      userId: data.id,
      nom: data.nom,
      email: data.email,
    },
    role,
  };
};

const persistSession = (data) => {
  const session = normalizeLogin(data);
  if (data.token) {
    localStorage.setItem("epart_token", data.token);
  }
  localStorage.setItem("epart_user", JSON.stringify(session.user));
  localStorage.setItem("epart_role", session.role);
  return session;
};

// Initialisation d'Axios
const getApiClient = () => {
  const { apiUrl } = getConfig();
  const token = localStorage.getItem("epart_token");
  return axios.create({
    baseURL: apiUrl,
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
    },
  });
};

// ==========================================
// BASE DE DONNÉES DE SIMULATION (MOCK DB)
// ==========================================
const INITIAL_DB = {
  citizens: [],
  institutions: [],
  admins: [
    { id_admin: 1, nom: "Administrateur", email: "admin@eparticipation.com", mot_de_passe: "admin88222", rôle: "SuperAdmin", date_creation: "2026-01-01" }
  ],
  projects: [],
  ideas: [],
  votes: [],
  comments: [],
  evaluations: [],
  notifications: []
};
const MOCK_DB_VERSION = "frontend-empty-v2";

// Charger ou réinitialiser la base de données mockée
export const getMockDb = () => {
  if (localStorage.getItem("epart_db_version") !== MOCK_DB_VERSION) {
    localStorage.setItem("epart_db", JSON.stringify(INITIAL_DB));
    localStorage.setItem("epart_db_version", MOCK_DB_VERSION);
    return INITIAL_DB;
  }

  const db = localStorage.getItem("epart_db");
  if (!db) {
    localStorage.setItem("epart_db", JSON.stringify(INITIAL_DB));
    localStorage.setItem("epart_db_version", MOCK_DB_VERSION);
    return INITIAL_DB;
  }
  return JSON.parse(db);
};

export const saveMockDb = (db) => {
  localStorage.setItem("epart_db", JSON.stringify(db));
};

export const resetMockDb = () => {
  localStorage.setItem("epart_db", JSON.stringify(INITIAL_DB));
  localStorage.setItem("epart_db_version", MOCK_DB_VERSION);
  return INITIAL_DB;
};

// Helper pour simuler un délai réseau dans le mock mode
const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

// ==========================================
// EXPORTATION DES SERVICES API / MOCK
// ==========================================

export const apiService = {
  // --- CONFIGURATION ---
  getConfig,
  setConfig: (mode, apiUrl) => {
    localStorage.setItem("epart_mode", mode);
    localStorage.setItem("epart_api_url", apiUrl);
  },
  resetDb: () => {
    return resetMockDb();
  },

  // --- AUTHENTIFICATION ---
  login: async (email, password) => {
    const { mode } = getConfig();
    if (mode === "api") {
      try {
        const response = await getApiClient().post("/auth/login", { email, password });
        return persistSession(response.data);
      } catch (err) {
        // Extraire le vrai message d'erreur du backend
        const backendMessage = err.response?.data?.message;
        throw new Error(backendMessage || "Identifiants incorrects.");
      }
    } else {
      await delay();
      const db = getMockDb();
      
      // Chercher chez les citoyens
      const citizen = db.citizens.find(c => c.email === email && c.mot_de_passe === password);
      if (citizen) {
        if (citizen.statut === "bloqué") {
          throw new Error("Votre compte a été bloqué par l'administrateur.");
        }
        const user = { id: citizen.id_citoyen, nom: citizen.nom, email: citizen.email };
        localStorage.setItem("epart_user", JSON.stringify(user));
        localStorage.setItem("epart_role", "citoyen");
        return { user, role: "citoyen" };
      }

      // Chercher chez les institutions
      const inst = db.institutions.find(i => i.email === email && i.mot_de_passe === password);
      if (inst) {
        if (inst.statut === "bloqué") {
          throw new Error("Ce compte institutionnel est suspendu.");
        }
        const user = { id: inst.id_institution, nom: inst.nom_institution, email: inst.email, type_institution: inst.type_institution };
        localStorage.setItem("epart_user", JSON.stringify(user));
        localStorage.setItem("epart_role", "institution");
        return { user, role: "institution" };
      }

      // Chercher chez les admins
      const admin = db.admins.find(a => a.email === email && a.mot_de_passe === password);
      if (admin) {
        const user = { id: admin.id_admin, nom: admin.nom, email: admin.email, role: admin.rôle };
        localStorage.setItem("epart_user", JSON.stringify(user));
        localStorage.setItem("epart_role", "admin");
        return { user, role: "admin" };
      }

      throw new Error("Identifiants incorrects.");
    }
  },

  registerCitizen: async (nom, email, password) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().post("/auth/register", { nom, email, password });
      return response.data;
    } else {
      await delay();
      const db = getMockDb();
      if (db.citizens.some(c => c.email === email) || db.institutions.some(i => i.email === email) || db.admins.some(a => a.email === email)) {
        throw new Error("Cet email est déjà utilisé.");
      }
      const newCitizen = {
        id_citoyen: db.citizens.length > 0 ? Math.max(...db.citizens.map(c => c.id_citoyen)) + 1 : 1,
        nom,
        email,
        mot_de_passe: password,
        date_inscription: new Date().toISOString().split("T")[0],
        statut: "actif"
      };
      db.citizens.push(newCitizen);
      saveMockDb(db);
      return { success: true, citizen: newCitizen };
    }
  },

  registerInstitution: async (nom, email, password, typeInstitution) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().post("/admin/institutions", {
        nom,
        email,
        password,
        nomInstitution: nom,
        typeInstitution,
      });
      return response.data;
    } else {
      await delay();
      const db = getMockDb();
      if (db.citizens.some(c => c.email === email) || db.institutions.some(i => i.email === email) || db.admins.some(a => a.email === email)) {
        throw new Error("Cet email est déjà utilisé.");
      }
      const newInst = {
        id_institution: db.institutions.length > 0 ? Math.max(...db.institutions.map(i => i.id_institution)) + 1 : 1,
        nom_institution: nom,
        email,
        mot_de_passe: password,
        type_institution: typeInstitution,
        statut: "actif",
        date_creation: new Date().toISOString().split("T")[0]
      };
      db.institutions.push(newInst);
      saveMockDb(db);
      return { success: true, institution: newInst };
    }
  },

  getCurrentUser: () => {
    const user = localStorage.getItem("epart_user");
    const role = localStorage.getItem("epart_role");
    return user ? { user: JSON.parse(user), role } : null;
  },

  refreshSession: async () => {
    const { mode } = getConfig();
    const token = localStorage.getItem("epart_token");
    if (mode !== "api" || !token) {
      return apiService.getCurrentUser();
    }

    try {
      const response = await getApiClient().get("/auth/me");
      return persistSession(response.data);
    } catch {
      return apiService.getCurrentUser();
    }
  },

  logout: () => {
    localStorage.removeItem("epart_token");
    localStorage.removeItem("epart_user");
    localStorage.removeItem("epart_role");
  },

  changePassword: async (oldPassword, newPassword) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().put("/users/change-password", {
        oldPassword,
        newPassword,
      });
      return response.data;
    }

    await delay();
    const session = apiService.getCurrentUser();
    if (!session) {
      throw new Error("Vous devez etre connecte.");
    }

    const db = getMockDb();
    const collections = {
      citoyen: { items: db.citizens, idKey: "id_citoyen" },
      institution: { items: db.institutions, idKey: "id_institution" },
      admin: { items: db.admins, idKey: "id_admin" },
    };
    const collection = collections[session.role];
    const user = collection?.items.find((item) => item[collection.idKey] === session.user.id);

    if (!user || user.mot_de_passe !== oldPassword) {
      throw new Error("L'ancien mot de passe est incorrect.");
    }

    user.mot_de_passe = newPassword;
    saveMockDb(db);
    return { message: "Mot de passe modifie avec succes." };
  },

  // --- PROJETS ---
  getProjects: async () => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().get("/projects", { params: { size: 100 } });
      return unwrapPage(response.data).map(normalizeProject);
    } else {
      await delay();
      const db = getMockDb();
      return db.projects.map(p => {
        const inst = db.institutions.find(i => i.id_institution === p.institution_id);
        return {
          ...p,
          nom_institution: inst ? inst.nom_institution : "Institution inconnue"
        };
      });
    }
  },

  createProject: async (title, description, type, dateDebut, dateFin, institutionId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().post("/projects", {
        titre: title,
        description,
        type,
        dateDebut,
        dateFin,
        institutionId,
      });
      return normalizeProject(response.data);
    } else {
      await delay();
      const db = getMockDb();
      const newProject = {
        id_projet: db.projects.length > 0 ? Math.max(...db.projects.map(p => p.id_projet)) + 1 : 1,
        titre: title,
        description,
        type,
        statut: "en cours",
        institution_id: Number(institutionId),
        date_debut: dateDebut,
        date_fin: dateFin
      };
      db.projects.push(newProject);

      // Créer une notification globale pour les citoyens
      const inst = db.institutions.find(i => i.id_institution === Number(institutionId));
      const instName = inst ? inst.nom_institution : "Une institution";
      db.citizens.forEach(c => {
        db.notifications.push({
          id_notification: db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id_notification)) + 1 : 1,
          message: `Nouveau projet publié par ${instName} : "${title}". Donnez votre avis !`,
          type: "projet",
          destinataire_type: "citoyen",
          destinataire_id: c.id_citoyen,
          lu: "non",
          date_envoi: new Date().toISOString().split("T")[0]
        });
      });

      saveMockDb(db);
      return newProject;
    }
  },

  updateProjectStatus: async (projectId, status) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const current = await getApiClient().get(`/projects/${projectId}`);
      const project = current.data;
      const response = await getApiClient().put(`/projects/${projectId}`, {
        titre: project.titre,
        description: project.description,
        type: project.type,
        status: projectStatusToBackend(status),
        dateDebut: project.dateDebut,
        dateFin: project.dateFin,
        institutionId: project.institutionId,
      });
      return normalizeProject(response.data);
    } else {
      await delay();
      const db = getMockDb();
      const projIndex = db.projects.findIndex(p => p.id_projet === Number(projectId));
      if (projIndex > -1) {
        db.projects[projIndex].statut = status;
        
        // Notifier les citoyens du changement de statut du projet
        const title = db.projects[projIndex].titre;
        db.citizens.forEach(c => {
          db.notifications.push({
            id_notification: db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id_notification)) + 1 : 1,
            message: `Le projet "${title}" a changé de statut. Il est maintenant : ${status.toUpperCase()}.`,
            type: "projet",
            destinataire_type: "citoyen",
            destinataire_id: c.id_citoyen,
            lu: "non",
            date_envoi: new Date().toISOString().split("T")[0]
          });
        });

        saveMockDb(db);
        return db.projects[projIndex];
      }
      throw new Error("Projet introuvable.");
    }
  },

  // --- IDEES ---
  getIdeas: async () => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().get("/ideas", { params: { size: 100 } });
      return unwrapPage(response.data).map(normalizeIdea);
    } else {
      await delay();
      const db = getMockDb();
      return db.ideas.map(id => {
        const citizen = db.citizens.find(c => c.id_citoyen === id.citoyen_id);
        const project = db.projects.find(p => p.id_projet === id.projet_id);
        return {
          ...id,
          nom_citoyen: citizen ? citizen.nom : "Citoyen anonyme",
          titre_projet: project ? project.titre : "Général / Aucun projet"
        };
      });
    }
  },

  createIdea: async (title, description, citizenId, projectId = null) => {
    const { mode } = getConfig();
    if (mode === "api") {
      if (!projectId) {
        throw new Error("Veuillez sélectionner un projet pour envoyer une idée au backend.");
      }
      const response = await getApiClient().post("/ideas", {
        titre: title,
        description,
        projectId,
      });
      return normalizeIdea(response.data);
    } else {
      await delay();
      const db = getMockDb();
      const newIdea = {
        id_idee: db.ideas.length > 0 ? Math.max(...db.ideas.map(i => i.id_idee)) + 1 : 1,
        titre: title,
        description,
        citoyen_id: Number(citizenId),
        projet_id: projectId ? Number(projectId) : null,
        statut: "en attente",
        date_creation: new Date().toISOString().split("T")[0]
      };
      db.ideas.push(newIdea);

      // Notifier l'institution concernée (si l'idée est rattachée à un projet) ou l'admin
      if (projectId) {
        const project = db.projects.find(p => p.id_projet === Number(projectId));
        if (project) {
          db.notifications.push({
            id_notification: db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id_notification)) + 1 : 1,
            message: `Une nouvelle idée citoyenne a été proposée pour votre projet "${project.titre}".`,
            type: "idée",
            destinataire_type: "institution",
            destinataire_id: project.institution_id,
            lu: "non",
            date_envoi: new Date().toISOString().split("T")[0]
          });
        }
      }

      saveMockDb(db);
      return newIdea;
    }
  },

  updateIdeaStatus: async (ideaId, status) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const action = status === "acceptée" ? "validate" : "refuse";
      const response = await getApiClient().put(`/ideas/${ideaId}/${action}`);
      return normalizeIdea(response.data);
    } else {
      await delay();
      const db = getMockDb();
      const ideaIndex = db.ideas.findIndex(i => i.id_idee === Number(ideaId));
      if (ideaIndex > -1) {
        db.ideas[ideaIndex].statut = status;
        
        // Notifier le citoyen créateur de l'idée
        const creatorId = db.ideas[ideaIndex].citoyen_id;
        const ideaTitle = db.ideas[ideaIndex].titre;
        db.notifications.push({
          id_notification: db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id_notification)) + 1 : 1,
          message: `Votre idée "${ideaTitle}" a été modifiée. Nouveau statut : ${status.toUpperCase()}.`,
          type: "idée",
          destinataire_type: "citoyen",
          destinataire_id: creatorId,
          lu: "non",
          date_envoi: new Date().toISOString().split("T")[0]
        });

        saveMockDb(db);
        return db.ideas[ideaIndex];
      }
      throw new Error("Idée introuvable.");
    }
  },

  // --- VOTES ---
  getVotes: async () => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().get("/votes");
      return unwrapPage(response.data).map(normalizeVote);
    } else {
      await delay();
      return getMockDb().votes;
    }
  },

  castVote: async (citizenId, targetType, targetId, voteValue) => {
    const { mode } = getConfig();
    if (mode === "api") {
      if (targetType !== "project") {
        throw new Error("Le backend actuel ne prend en charge que les votes sur les projets.");
      }
      try {
        const response = await getApiClient().post("/votes", {
          projectId: targetId,
          voteValue: voteToBackend(voteValue),
        });
        return normalizeVote(response.data);
      } catch (err) {
        const backendMessage = err.response?.data?.message;
        throw new Error(backendMessage || err.message || "Impossible d'enregistrer le vote.");
      }
    } else {
      await delay();
      const db = getMockDb();
      
      // Chercher si un vote existe déjà pour ce citoyen sur cette cible
      const existingVoteIndex = targetType === "project"
        ? db.votes.findIndex(v => v.citoyen_id === Number(citizenId) && v.projet_id === Number(targetId))
        : db.votes.findIndex(v => v.citoyen_id === Number(citizenId) && v.idee_id === Number(targetId));

      if (existingVoteIndex > -1) {
        // Mettre à jour le vote
        db.votes[existingVoteIndex].valeur_vote = voteValue;
        db.votes[existingVoteIndex].date_vote = new Date().toISOString().split("T")[0];
      } else {
        // Créer un vote
        const newVote = {
          id_vote: db.votes.length > 0 ? Math.max(...db.votes.map(v => v.id_vote)) + 1 : 1,
          citoyen_id: Number(citizenId),
          projet_id: targetType === "project" ? Number(targetId) : undefined,
          idee_id: targetType === "idea" ? Number(targetId) : undefined,
          valeur_vote: voteValue,
          date_vote: new Date().toISOString().split("T")[0]
        };
        db.votes.push(newVote);
      }
      saveMockDb(db);
      return { success: true };
    }
  },

  // --- COMMENTAIRES ---
  getComments: async () => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().get("/commentaires", { params: { size: 100 } });
      return unwrapPage(response.data).map(normalizeComment);
    } else {
      await delay();
      const db = getMockDb();
      return db.comments.map(c => {
        const citizen = db.citizens.find(cit => cit.id_citoyen === c.citoyen_id);
        return {
          ...c,
          nom_citoyen: citizen ? citizen.nom : "Citoyen anonyme"
        };
      });
    }
  },

  createComment: async (contenu, citizenId, targetType, targetId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      if (targetType !== "project") {
        throw new Error("Le backend actuel ne prend en charge que les commentaires sur les projets.");
      }
      const response = await getApiClient().post("/commentaires", {
        contenu,
        projectId: targetId,
      });
      return normalizeComment(response.data);
    } else {
      await delay();
      const db = getMockDb();
      const newComment = {
        id_commentaire: db.comments.length > 0 ? Math.max(...db.comments.map(c => c.id_commentaire)) + 1 : 1,
        contenu,
        citoyen_id: Number(citizenId),
        projet_id: targetType === "project" ? Number(targetId) : undefined,
        idee_id: targetType === "idea" ? Number(targetId) : undefined,
        date_commentaire: new Date().toISOString().split("T")[0]
      };
      db.comments.push(newComment);
      saveMockDb(db);
      
      const citizen = db.citizens.find(cit => cit.id_citoyen === Number(citizenId));
      return {
        ...newComment,
        nom_citoyen: citizen ? citizen.nom : "Citoyen anonyme"
      };
    }
  },

  deleteComment: async (commentId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().delete(`/commentaires/${commentId}`);
      return response.data;
    } else {
      await delay();
      const db = getMockDb();
      db.comments = db.comments.filter(c => c.id_commentaire !== Number(commentId));
      saveMockDb(db);
      return { success: true };
    }
  },

  // --- EVALUATIONS ---
  getEvaluations: async () => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().get("/evaluations");
      return unwrapPage(response.data).map(normalizeEvaluation);
    } else {
      await delay();
      return getMockDb().evaluations;
    }
  },

  createEvaluation: async (note, citizenId, projectId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().post("/evaluations", { note, projectId });
      return normalizeEvaluation(response.data);
    } else {
      await delay();
      const db = getMockDb();
      
      // Chercher si une note existe déjà pour ce citoyen sur ce projet
      const existingEvalIndex = db.evaluations.findIndex(e => e.citoyen_id === Number(citizenId) && e.projet_id === Number(projectId));

      if (existingEvalIndex > -1) {
        db.evaluations[existingEvalIndex].note = Number(note);
        db.evaluations[existingEvalIndex].date_evaluation = new Date().toISOString().split("T")[0];
      } else {
        const newEval = {
          id_evaluation: db.evaluations.length > 0 ? Math.max(...db.evaluations.map(e => e.id_evaluation)) + 1 : 1,
          note: Number(note),
          citoyen_id: Number(citizenId),
          projet_id: Number(projectId),
          date_evaluation: new Date().toISOString().split("T")[0]
        };
        db.evaluations.push(newEval);
      }
      saveMockDb(db);
      return { success: true };
    }
  },

  // --- NOTIFICATIONS ---
  getNotifications: async (destinataireType, destinataireId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().get("/notifications", { params: { size: 100 } });
      return unwrapPage(response.data).map(normalizeNotification);
    } else {
      await delay();
      const db = getMockDb();
      return db.notifications
        .filter(n => n.destinataire_type === destinataireType && n.destinataire_id === Number(destinataireId))
        .sort((a, b) => new Date(b.date_envoi) - new Date(a.date_envoi));
    }
  },

  markNotificationRead: async (notificationId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().put(`/notifications/${notificationId}/read`);
      return response.data;
    } else {
      await delay();
      const db = getMockDb();
      const index = db.notifications.findIndex(n => n.id_notification === Number(notificationId));
      if (index > -1) {
        db.notifications[index].lu = "oui";
        saveMockDb(db);
        return db.notifications[index];
      }
      throw new Error("Notification introuvable.");
    }
  },

  markAllNotificationsRead: async (destinataireType, destinataireId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const notifications = await apiService.getNotifications(destinataireType, destinataireId);
      await Promise.all(
        notifications
          .filter((notification) => notification.lu === "non")
          .map((notification) => getApiClient().put(`/notifications/${notification.id_notification}/read`))
      );
      return { success: true };
    } else {
      await delay();
      const db = getMockDb();
      db.notifications = db.notifications.map(n => {
        if (n.destinataire_type === destinataireType && n.destinataire_id === Number(destinataireId)) {
          return { ...n, lu: "oui" };
        }
        return n;
      });
      saveMockDb(db);
      return { success: true };
    }
  },

  deleteNotification: async (notificationId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().delete(`/notifications/${notificationId}`);
      return response.data;
    } else {
      await delay();
      const db = getMockDb();
      db.notifications = db.notifications.filter(n => n.id_notification !== Number(notificationId));
      saveMockDb(db);
      return { success: true };
    }
  },

  createNotification: async (message, type, destinataireType, destinataireId) => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().post("/notifications", { message, type, destinataire_type: destinataireType, destinataire_id: destinataireId });
      return response.data;
    } else {
      await delay();
      const db = getMockDb();
      const newNotif = {
        id_notification: db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id_notification)) + 1 : 1,
        message,
        type,
        destinataire_type: destinataireType,
        destinataire_id: destinataireId === "all" ? "all" : Number(destinataireId),
        lu: "non",
        date_envoi: new Date().toISOString().split("T")[0]
      };

      if (destinataireId === "all") {
        // Créer une notification individuelle pour chaque utilisateur du type donné
        if (destinataireType === "citoyen") {
          db.citizens.forEach(c => {
            db.notifications.push({
              ...newNotif,
              id_notification: db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id_notification)) + 1 : 1,
              destinataire_id: c.id_citoyen
            });
          });
        } else {
          db.institutions.forEach(i => {
            db.notifications.push({
              ...newNotif,
              id_notification: db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id_notification)) + 1 : 1,
              destinataire_id: i.id_institution
            });
          });
        }
      } else {
        db.notifications.push(newNotif);
      }

      saveMockDb(db);
      return { success: true };
    }
  },

  // --- SYSTEM ADMIN ACTIONS ---
  getUsers: async () => {
    const { mode } = getConfig();
    if (mode === "api") {
      const response = await getApiClient().get("/admin/users");
      return response.data;
    } else {
      await delay();
      const db = getMockDb();
      return {
        citizens: db.citizens,
        institutions: db.institutions
      };
    }
  },

  toggleUserStatus: async (role, userId, currentStatus) => {
    const { mode } = getConfig();
    const newStatus = currentStatus === "actif" ? "bloqué" : "actif";
    if (mode === "api") {
      const response = await getApiClient().put(`/admin/users/${role}/${userId}/status`, { statut: newStatus });
      return response.data;
    } else {
      await delay();
      const db = getMockDb();
      if (role === "citoyen") {
        const idx = db.citizens.findIndex(c => c.id_citoyen === Number(userId));
        if (idx > -1) db.citizens[idx].statut = newStatus;
      } else {
        const idx = db.institutions.findIndex(i => i.id_institution === Number(userId));
        if (idx > -1) db.institutions[idx].statut = newStatus;
      }
      saveMockDb(db);
      return { success: true, newStatus };
    }
  },

  getStats: async () => {
    const { mode } = getConfig();
    if (mode === "api") {
      let adminStats;
      try {
        const response = await getApiClient().get("/admin/stats");
        adminStats = response.data;
      } catch {
        adminStats = {};
      }
      const [projects, ideas, votes, comments, usersData] = await Promise.all([
        apiService.getProjects(),
        apiService.getIdeas(),
        apiService.getVotes(),
        apiService.getComments(),
        apiService.getUsers().catch(() => ({ citizens: [], institutions: [] })),
      ]);
      const yesVotes = votes.filter(v => v.valeur_vote === "oui").length;
      const noVotes = votes.filter(v => v.valeur_vote === "non").length;
      return {
        ...adminStats,
        citizensCount: usersData.citizens?.length ?? adminStats.citizensCount ?? 0,
        institutionsCount: usersData.institutions?.length ?? adminStats.totalInstitutions ?? adminStats.institutionsCount ?? 0,
        projectsCount: adminStats.totalProjects ?? adminStats.projectsCount ?? projects.length,
        ideasCount: adminStats.totalIdeas ?? adminStats.ideasCount ?? ideas.length,
        votesCount: adminStats.totalVotes ?? adminStats.votesCount ?? votes.length,
        commentsCount: comments.length,
        votesDistribution: { oui: yesVotes, non: noVotes },
        projectsDistribution: {
          en_cours: projects.filter((p) => normalizeStatus(p.statut) === "en cours").length,
          valide: projects.filter((p) => normalizeStatus(p.statut) === "valide").length,
          rejete: projects.filter((p) => normalizeStatus(p.statut) === "rejete").length,
        },
      };
    } else {
      await delay();
      const db = getMockDb();
      
      const totalCitizens = db.citizens.length;
      const totalInstitutions = db.institutions.length;
      const totalProjects = db.projects.length;
      const totalIdeas = db.ideas.length;
      const totalVotes = db.votes.length;
      const totalComments = db.comments.length;

      // Votes stats
      const yesVotes = db.votes.filter(v => v.valeur_vote === "oui").length;
      const noVotes = db.votes.filter(v => v.valeur_vote === "non").length;

      // Projects breakdown
      const activeProj = db.projects.filter((p) => normalizeStatus(p.statut) === "en cours").length;
      const validatedProj = db.projects.filter((p) => normalizeStatus(p.statut) === "valide").length;
      const rejectedProj = db.projects.filter((p) => normalizeStatus(p.statut) === "rejete").length;

      return {
        citizensCount: totalCitizens,
        institutionsCount: totalInstitutions,
        projectsCount: totalProjects,
        ideasCount: totalIdeas,
        votesCount: totalVotes,
        commentsCount: totalComments,
        votesDistribution: { oui: yesVotes, non: noVotes },
        projectsDistribution: { en_cours: activeProj, valide: validatedProj, rejete: rejectedProj }
      };
    }
  }
};
