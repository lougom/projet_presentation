/*
** EPITECH PROJECT, 2026
** job_aggregator
** File description:
** offer
*/

const staticJobs = {
    default: {
        title: "Développeur Frontend React",
        companyName: "WorkSwipe Studio",
        contractTypes: "CDI",
        formattedPlaces: "Rennes, France",
        requiredExperience: "2 ans d'expérience",
        date: "Publié récemment",
        skillsList: ["JavaScript", "React", "HTML", "CSS", "Accessibilité"],
        descriptionPreview: "Rejoignez une équipe produit qui construit une expérience claire et rapide pour aider les candidats à trouver les offres tech qui leur correspondent.",
        missions: [
            "Créer et améliorer des composants frontend réutilisables.",
            "Participer à l'intégration des maquettes et au responsive design.",
            "Collaborer avec l'équipe backend pour afficher les données des offres.",
            "Améliorer l'accessibilité et la performance des pages."
        ]
    },
    "1": {
        title: "Développeur Full Stack JavaScript",
        companyName: "Tech Rennes Lab",
        contractTypes: "Alternance",
        formattedPlaces: "Rennes, France",
        requiredExperience: "Débutant accepté",
        date: "Publié il y a 3 jours",
        skillsList: ["Node.js", "Express", "MySQL", "JavaScript"],
        descriptionPreview: "Vous participerez à la création de fonctionnalités web pour une plateforme de recherche d'emploi tech.",
        missions: [
            "Développer des interfaces simples et maintenables.",
            "Créer des routes backend avec Express.",
            "Brancher les pages frontend aux données de l'API.",
            "Participer aux revues de code avec l'équipe."
        ]
    }
};

const params = new URLSearchParams(window.location.search);
const jobId = params.get("id");
const job = staticJobs[jobId] || staticJobs.default;
const returnLink = document.querySelector("#returnLink");

if (returnLink) {
    returnLink.addEventListener("click", (event) => {
        if (window.history.length > 1) {
            event.preventDefault();
            window.history.back();
        }
    });
}

function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element) {
        element.textContent = value;
    }
}

function renderSkills(skills) {
    const skillsContainer = document.querySelector("#skillsList");
    if (!skillsContainer) {
        return;
    }

    skillsContainer.innerHTML = "";
    skills.forEach((skill) => {
        const tag = document.createElement("span");
        tag.textContent = skill;
        skillsContainer.appendChild(tag);
    });
}

function renderMissions(missions) {
    const missionsContainer = document.querySelector("#jobMissions");
    if (!missionsContainer) {
        return;
    }

    missionsContainer.innerHTML = "";
    missions.forEach((mission) => {
        const item = document.createElement("li");
        item.textContent = mission;
        missionsContainer.appendChild(item);
    });
}

function getInitials(companyName) {
    return companyName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("");
}

setText("#jobTitle", job.title);
setText("#companyName", job.companyName);
setText("#contractType", job.contractTypes);
setText("#jobLocation", job.formattedPlaces);
setText("#jobExperience", job.requiredExperience);
setText("#jobDate", job.date);
setText("#jobDescription", job.descriptionPreview);
setText("#summaryCompany", job.companyName);
setText("#summaryLocation", job.formattedPlaces);
setText("#summaryContract", job.contractTypes);
setText("#companyBadge", getInitials(job.companyName));
renderSkills(job.skillsList);
renderMissions(job.missions);
