import bcrypt from "bcryptjs";
import User from "../../Models/User.js";
import AuditLog from "../../Models/AuditLog.js";

const userChangedAt = async (userId) => {
  const logs = await AuditLog.find({
    targetId: userId,
    action: { $in: ["password_changed", "password_reset"] },
  }).sort({ createdAt: -1 }).limit(20);

  const change = logs.find((log) => {
    if (log.details === "Mot de passe régénéré par le client") return false;
    if (log.action === "password_changed") return true;
    return log.actorId && String(log.actorId) === String(log.targetId);
  });

  return change?.createdAt || null;
};

const GetStaffUsers = async (req, res) => {
  try {
    // Vérifier que l'utilisateur est un client
    if (req.user.role !== 'client') {
      return res.status(403).json({
        message: "Accès non autorisé",
        type: "danger"
      });
    }

    const staffUsers = await User.find({
      createdBy: req.user._id
    }).sort({ createdAt: -1 });

    const usersWithPassword = await Promise.all(staffUsers.map(async (user) => {
      const userObj = user.toObject();
      delete userObj.password;

      let stillTheAdminPassword = false;
      if (user.plainPassword && user.password) {
        try {
          stillTheAdminPassword = await bcrypt.compare(user.plainPassword, user.password);
        } catch {
          stillTheAdminPassword = false;
        }
      }

      const changedByUser = user.passwordOrigin === "user" || (user.plainPassword && !stillTheAdminPassword);

      if (changedByUser) {
        if (!userObj.passwordChangedAt) {
          userObj.passwordChangedAt = await userChangedAt(user._id);
        }
        userObj.plainPassword = null;
        userObj.passwordOrigin = "user";

        if (user.plainPassword || user.passwordOrigin !== "user") {
          await User.updateOne({ _id: user._id }, {
            $unset: { plainPassword: 1 },
            $set: {
              passwordOrigin: "user",
              ...(userObj.passwordChangedAt ? { passwordChangedAt: userObj.passwordChangedAt } : {}),
            },
          });
        }
      }

      return {
        ...userObj,
        actif: user.actif !== false,
      };
    }));

    res.status(200).json({
      message: "Utilisateurs récupérés avec succès",
      type: "success",
      users: usersWithPassword
    });
  } catch (err) {
    console.error("Erreur lors de la récupération des utilisateurs :", err);
    res.status(500).json({
      message: "Erreur lors de la récupération des utilisateurs",
      type: "danger"
    });
  }
};

export default GetStaffUsers;

