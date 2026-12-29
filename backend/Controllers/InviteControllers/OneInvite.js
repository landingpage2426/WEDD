import Invite from "../../Models/Invite.js";
import User from "../../Models/User.js";
import { getWeddingDateForScanner, isWeddingScanClosed } from "../../services/weddingScanWindow.js";


const OneInvite  = async (req, res) => {
  const { inviteId } = req.params;

  try {
    const invite = await Invite.findOne({ inviteId });

    if (!invite) {
      return res.status(404).json({
        message: 'Invité non trouvé',
        type: 'danger'
      });
    }

    // ✅ Vérification de propriété ou accès via createdBy pour les staff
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

    // Le scan reste possible le jour du mariage et le lendemain.
    const dateMariage = await getWeddingDateForScanner(req.user, User);
    const isDatePassed = isWeddingScanClosed(dateMariage);

    res.status(200).json({
      message: 'Invité récupéré avec succès',
      type: 'success',
      invite,
      dateMariage: dateMariage,
      isDatePassed: isDatePassed
    });
  } catch (err) {
    console.error("Erreur lors de la récupération de l'invité :", err);
    res.status(500).json({
      message: "Erreur serveur",
      type: "danger"
    });
  }
}


export default OneInvite;