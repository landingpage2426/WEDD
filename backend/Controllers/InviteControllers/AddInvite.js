import Invite from "../../Models/Invite.js";
import { actorStamp } from "../../services/actorStamp.js";

const AddInvite = async (req, res) => {
    const {titre ,nom, prenom, telephone, email, nomTable, status} = req.body;
    //console.log("Données de l'invité :", req.body);
    try {
        // Vérifier les permissions : seuls les clients et managers peuvent ajouter des invités
        if (req.user.role === 'protocole') {
            return res.status(403).json({
                message: "Accès refusé : vous n'avez pas les permissions pour ajouter des invités",
                type: "danger"
            });
        }
        
        if (!nom || (titre !== 'couple' && !prenom)) {
            return res.status(400).json({
                message: titre === 'couple' ? "Le nom est requis" : "Le nom et le prénom sont requis",
                type: "danger"
            });
        }

        // Déterminer le userId : client ou client parent pour les staff
        let userIdToUse = req.user._id;
        if (req.user.role !== 'client' && req.user.createdBy) {
            userIdToUse = req.user.createdBy;
        }

        const actor = actorStamp(req.user);
        const newInvite = new Invite({
            titre,
            nom,
            prenom: titre === 'couple' ? (prenom || '-') : prenom,
            telephone: telephone || '',
            email: email || '',
            nomTable: nomTable ? String(nomTable).trim().toUpperCase() : nomTable,
            status: status === 'P' ? 'P' : 'A',
            image: req.file ? req.file.filename : null,
            createdAt: new Date(),
            createdByName: actor.name,
            createdByRole: actor.role,
            userId: userIdToUse
        });

        await newInvite.save();
        res.status(201).json({
            message: "Invité ajouté avec succès!",
            type: "success",
            invite: newInvite
        });

    } catch (err) {
        console.error("Erreur lors de l'enregistrement :", err);
        res.status(400).json({
            message: err.message,
            type: "danger"
        });
    }
};


export default AddInvite;