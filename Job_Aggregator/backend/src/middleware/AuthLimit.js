

const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
    windowMs:15 * 60 * 1000, // temps 15 minutes
    max: 5, // nombre d'essaies avant qu'on bloque

    keyGenerator:(req) => {

        return req.body.email || req.ip; // je bloque l'email envoyer par le body et pas l'ip
    },
    message: {
        message: "Trop de tentatives de connexion, veuillez ressayer dans 15 minutes."

    },

    standardHeaders: true, // je renvoi les infos dans les headers
    legacyHeaders: false,

    // j'ajoute ca pour dire a la librairie de ne pas s'inquiter de l'IPV6
    validate: {
        xForwardedForHeader: false,
        default:false
    }
               
});

module.exports = loginLimiter;