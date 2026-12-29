import Invite from "../../Models/Invite.js";
import User from "../../Models/User.js";
import { writeAudit } from "../../services/audit.js";
import { getWeddingDateForScanner, isWeddingScanClosed } from "../../services/weddingScanWindow.js";

const Presence = async (req, res) => {
  try {
    const inviteId = req.params.inviteId;
    
    if (!inviteId) {
      return res.status(400).json({ 
        message: "ID invité manquant",
        type: "danger"
      });
    }

    const invite = await Invite.findOne({ inviteId: String(inviteId).trim() });

    if (!invite) {
      return res.status(404).json({ 
        message: "Invité introuvable",
        type: "danger"
      });
    }

    // Vérification que l'invité a un userId
    if (!invite.userId) {
      console.error("Invité sans userId trouvé :", invite);
      return res.status(500).json({
        message: "Erreur : invité invalide",
        type: "danger"
      });
    }

    // Vérification que l'invité appartient à l'utilisateur connecté ou au client qui a créé le staff
    let hasAccess = false;
    if (req.user.role === 'client') {
      hasAccess = invite.userId.toString() === req.user._id.toString();
    } else if (req.user.createdBy) {
      // Pour les staff, vérifier qu'ils appartiennent au même client
      hasAccess = invite.userId.toString() === req.user.createdBy.toString();
    }
    
    if (!hasAccess) {
      return res.status(403).json({
        message: "Accès non autorisé à cet invité",
        type: "danger"
      });
    }

    if (req.user.actif === false) {
      return res.status(403).json({
        message: "Ce compte est désactivé",
        code: "ACCOUNT_DISABLED",
        type: "danger",
      });
    }

    if (req.user.createdBy) {
      const owner = await User.findById(req.user.createdBy).select("actif");
      if (owner?.actif === false) {
        return res.status(403).json({
          message: "Le compte client est désactivé",
          code: "ACCOUNT_DISABLED",
          type: "danger",
        });
      }
    }

    // Le scan reste possible le jour du mariage et le lendemain.
    const dateMariage = await getWeddingDateForScanner(req.user, User);
    const isDatePassed = isWeddingScanClosed(dateMariage);

    if (isDatePassed) {
      return res.status(400).json({
        dejaPresent: false,
        message: "⛔ Ce billet n'est plus valide. La date du mariage est déjà passée.",
        invite,
        type: "danger",
        isDatePassed: true
      });
    }

    const guestName = `${invite.prenom || ''} ${invite.nom || ''}`.trim();
    const markAbsent = req.body?.markAbsent === true;
    const scannerName = `${req.user.prenom || ''} ${req.user.nom || ''}`.trim() || req.user.email;
    const scannedAt = new Date();

    if (markAbsent) {
      if (invite.status !== 'P') {
        return res.status(200).json({
          dejaPresent: false,
          markedAbsent: false,
          message: "Cet invité n'est pas marqué présent",
          invite,
          type: "warning",
        });
      }

      await Invite.updateOne(
        { _id: invite._id },
        {
          $set: {
            status: 'A',
            exitAt: scannedAt,
            exitByName: scannerName,
            exitByRole: req.user.role,
          },
        }
      );
      invite.status = 'A';
      invite.exitAt = scannedAt;
      invite.exitByName = scannerName;
      invite.exitByRole = req.user.role;
      await writeAudit({
        action: 'absence',
        actorId: req.user._id,
        actorEmail: req.user.email,
        targetId: invite.userId,
        details: guestName,
      });

      return res.status(200).json({
        dejaPresent: false,
        markedAbsent: true,
        message: "Invité marqué comme absent",
        invite,
        type: "success",
      });
    }

    const dejaPresent = invite.status === 'P';

    if (!dejaPresent) {
      await Invite.updateOne(
        { _id: invite._id },
        {
          $set: {
            status: 'P',
            presenceAt: scannedAt,
            presenceByName: scannerName,
            presenceByRole: req.user.role,
            exitAt: null,
            exitByName: null,
            exitByRole: null,
          },
        }
      );
      invite.status = 'P';
      invite.presenceAt = scannedAt;
      invite.presenceByName = scannerName;
      invite.presenceByRole = req.user.role;
      invite.exitAt = null;
      invite.exitByName = null;
      invite.exitByRole = null;
      await writeAudit({
        action: 'presence',
        actorId: req.user._id,
        actorEmail: req.user.email,
        targetId: invite.userId,
        details: guestName,
      });
    }

    return res.status(200).json({
      dejaPresent,
      markedAbsent: false,
      message: dejaPresent
        ? "❗ Cet invité était déjà présent"
        : "✅ Présence enregistrée avec succès",
      invite,
      type: "success"
    });
  } catch (err) {
    console.error("Erreur serveur lors de l'enregistrement de la présence :", err);
    return res.status(500).json({ 
      message: "Erreur serveur : " + (err.message || "Erreur inconnue"),
      type: "danger",
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};


export default Presence;