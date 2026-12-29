import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import NavLink from '../components/NavLink';
import BlogRight from '../components/BlogRight';
import logo from "../assets/img/logo.png";
import { AnimatePresence, motion } from 'framer-motion';
import Countdown from '../components/Countdown';
import { useI18n } from '../i18n/I18nContext';

function Administration() {
  const { t, locale } = useI18n();
  const [staffUsers, setStaffUsers] = useState([]);
  const [loginLogs, setLoginLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    role: 'manager'
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newUserInfo, setNewUserInfo] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editFormData, setEditFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    role: 'manager'
  });
  const [regeneratingPassword, setRegeneratingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [revealedPasswords, setRevealedPasswords] = useState({});
  const [copiedKey, setCopiedKey] = useState('');
  const [userQuery, setUserQuery] = useState('');
  
  const navigate = useNavigate();
  const apiUrl = import.meta.env.VITE_API_URL;

  useEffect(() => {
    const userString = localStorage.getItem('user');
    if (userString) {
      const user = JSON.parse(userString);
      // Vérifier que l'utilisateur est un client
      if (user.role !== 'client') {
        navigate('/dashboard');
      }
    } else {
      navigate('/login-page');
    }
    fetchStaffUsers();
  }, []);

  const fetchStaffUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${apiUrl}/api/staff-users`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      setStaffUsers(response.data.users || []);
      const history = await axios.get(`${apiUrl}/api/login-history`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      setLoginLogs(history.data.logs || []);
    } catch (error) {
      console.error('Erreur lors de la récupération des utilisateurs:', error);
      if (error.response?.status === 403) {
        setError("Vous n'avez pas accès à cette page");
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleStaff = async (user) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${apiUrl}/api/staff-user/${user._id}/status`, {
        actif: user.actif === false,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      fetchStaffUsers();
    } catch (err) {
      setError(err.response?.data?.message || t('staff.history'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${apiUrl}/api/staff-user`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      setSuccess('Utilisateur créé avec succès !');
      setNewUserInfo({
        nom: response.data.user.nom,
        prenom: response.data.user.prenom,
        email: response.data.user.email,
        telephone: response.data.user.telephone || formData.telephone,
        password: response.data.password,
        role: response.data.user.role
      });
      setShowPasswordModal(true);
      setFormData({
        nom: '',
        prenom: '',
        email: '',
        telephone: '',
        role: 'manager'
      });
      setShowCreateForm(false);
      fetchStaffUsers();
    } catch (error) {
      console.error('Erreur lors de la création:', error);
      setError(error.response?.data?.message || "Erreur lors de la création de l'utilisateur");
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setEditFormData({
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      telephone: user.telephone,
      role: user.role
    });
    setShowEditForm(true);
    setNewPassword(null);
  };

  const handleRegeneratePassword = async () => {
    if (!editingUser) return;
    
    setRegeneratingPassword(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${apiUrl}/api/staff-user/${editingUser._id}/regenerate-password`, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      setNewPassword(response.data.password);
      setSuccess('Nouveau mot de passe généré avec succès !');
      // Mettre à jour l'utilisateur dans la liste
      fetchStaffUsers();
    } catch (error) {
      console.error('Erreur lors de la régénération:', error);
      setError(error.response?.data?.message || "Erreur lors de la régénération du mot de passe");
    } finally {
      setRegeneratingPassword(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Ne envoyer que les champs qui ont été modifiés (non vides)
    const updatedData = {};
    if (editFormData.nom && editFormData.nom.trim() !== '') updatedData.nom = editFormData.nom.trim();
    if (editFormData.prenom && editFormData.prenom.trim() !== '') updatedData.prenom = editFormData.prenom.trim();
    if (editFormData.email && editFormData.email.trim() !== '') updatedData.email = editFormData.email.trim();
    if (editFormData.telephone && editFormData.telephone.trim() !== '') updatedData.telephone = editFormData.telephone.trim();
    if (editFormData.role && editFormData.role.trim() !== '') updatedData.role = editFormData.role.trim();

    // Vérifier qu'au moins un champ a été modifié
    if (Object.keys(updatedData).length === 0) {
      setError('Veuillez modifier au moins un champ');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.put(`${apiUrl}/api/staff-user/${editingUser._id}`, updatedData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      setSuccess('Utilisateur modifié avec succès !');
      setShowEditForm(false);
      setEditingUser(null);
      fetchStaffUsers();
    } catch (error) {
      console.error('Erreur lors de la modification:', error);
      setError(error.response?.data?.message || "Erreur lors de la modification de l'utilisateur");
    }
  };

  const handleDelete = (user) => {
    setUserToDelete(user);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${apiUrl}/api/staff-user/${userToDelete._id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      setSuccess('Utilisateur supprimé avec succès !');
      setShowDeleteConfirm(false);
      setUserToDelete(null);
      fetchStaffUsers();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      setError(error.response?.data?.message || "Erreur lors de la suppression de l'utilisateur");
      setShowDeleteConfirm(false);
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem("token");
      await axios.post(`${apiUrl}/api/logout`, {}, {
        headers: { 'Content-Type': 'application/json' }
      });
      navigate('/');
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }
  };

  const copyToClipboard = (text, key = 'plain') => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((current) => (current === key ? '' : current)), 2000);
    }).catch(() => {
      setError(locale === 'en' ? 'Could not copy the message.' : 'Impossible de copier le message.');
    });
  };

  const credentialsMessage = (person) => {
    const name = [person.prenom, person.nom].filter(Boolean).join(' ').trim();
    const password = person.password || person.plainPassword;
    const url = `${window.location.origin}/login-page`;
    const resetUrl = `${window.location.origin}/forgot-password`;
    if (locale === 'en') {
      return [
        `Hello${name ? ` ${name}` : ''},`,
        '',
        'These are your sign-in details for WEDD.',
        '',
        `Email: ${person.email}`,
        `Password: ${password}`,
        '',
        `Sign-in page: ${url}`,
        '',
        'You can change this password at any time. To choose a new one, open the forgotten password page:',
        resetUrl,
        '',
        'Please keep this message. It contains the email and password used to sign in to WEDD.',
      ].join('\n');
    }
    return [
      `Bonjour${name ? ` ${name}` : ''},`,
      '',
      'Voici vos identifiants pour vous connecter à WEDD.',
      '',
      `Email : ${person.email}`,
      `Mot de passe : ${password}`,
      '',
      `Page de connexion : ${url}`,
      '',
      'Vous pouvez modifier ce mot de passe entre-temps. Pour en choisir un nouveau, ouvrez la page mot de passe oublié :',
      resetUrl,
      '',
      'Conservez ce message. Il contient l’email et le mot de passe qui permettent de se connecter à WEDD.',
    ].join('\n');
  };

  const whatsappNumber = (telephone) => {
    const digits = String(telephone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('00')) return digits.slice(2);
    if (digits.startsWith('237')) return digits;
    if (digits.startsWith('0')) return `237${digits.slice(1)}`;
    if (digits.length <= 9) return `237${digits}`;
    return digits;
  };

  const shareButtons = (person, password, key) => {
    const message = credentialsMessage({ ...person, password });
    const phone = whatsappNumber(person.telephone);
    const subject = locale === 'en' ? 'Your WEDD sign-in details' : 'Vos identifiants pour vous connecter à WEDD';
    const mailto = `mailto:${person.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    const buttonClass = 'inline-flex items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40';
    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!password}
          onClick={() => copyToClipboard(message, key)}
          className={`${buttonClass} border-emerald-300 text-emerald-800 hover:bg-emerald-50`}
        >
          {copiedKey === key ? t('staff.copied') : t('staff.copy')}
        </button>
        <a
          href={password ? mailto : undefined}
          className={`${buttonClass} border-sky-300 text-sky-800 hover:bg-sky-50 ${password ? '' : 'pointer-events-none opacity-40'}`}
        >
          {t('staff.sendEmail')}
        </a>
        <button
          type="button"
          disabled={!password || !phone}
          title={!phone ? t('staff.noPhone') : undefined}
          onClick={() => window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')}
          className={`${buttonClass} border-green-300 bg-green-600 text-white hover:bg-green-700`}
        >
          {t('staff.sendWhatsapp')}
        </button>
      </div>
    );
  };

  const togglePasswordVisibility = (userId) => {
    setRevealedPasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const maskPassword = (password) => {
    if (!password) return '••••••••';
    return '•'.repeat(password.length);
  };

  const passwordOriginOf = (user) => {
    if (user.passwordOrigin === 'user' || user.passwordOrigin === 'admin') return user.passwordOrigin;
    return user.plainPassword ? 'admin' : '';
  };

  const visiblePassword = (user) => (
    passwordOriginOf(user) === 'admin' ? (user.plainPassword || '') : ''
  );

  const passwordStamp = (user) => {
    const origin = passwordOriginOf(user);
    if (!origin) return null;
    const at = user.passwordChangedAt || (origin === 'admin' ? user.createdAt : null);
    return {
      origin,
      when: at ? new Date(at).toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short' }) : '',
    };
  };

  const normalizeSearch = (value) => String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const visibleUsers = staffUsers.filter((user) => {
    const query = userQuery.trim();
    if (!query) return true;
    const haystack = normalizeSearch([user.prenom, user.nom, user.email, user.telephone].filter(Boolean).join(' '));
    const phoneDigits = String(user.telephone || '').replace(/\D/g, '');
    const queryDigits = query.replace(/\D/g, '');
    return haystack.includes(normalizeSearch(query)) || (queryDigits.length > 0 && phoneDigits.includes(queryDigits));
  });

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      {/* Menu gauche */}
      <div className="hidden md:block w-1/5 bg-white shadow-lg">
        <NavLink />
      </div>

      {/* Mobile Header */}
      <header className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 bg-gray-100 px-3 py-2 md:hidden">
        <img src={logo} className="h-11 rounded-full" alt="logo-wedd" />
        <Countdown />
        <button
          className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-900 transition-colors"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰
        </button>
      </header>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            className="bg-gray-200 text-dark flex flex-col gap-4 p-4 w-full md:hidden"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.dashboard')}</Link>
            <Link to="/liste-reunions" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.meetings')}</Link>
            <Link to="/ajout-invite" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.addGuest')}</Link>
            <Link to="/recherche-invite" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.searchGuest')}</Link>
            <Link to="/administration" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors font-bold">{t('staff.title')}</Link>
            <Link to="/profil" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.profile')}</Link>
            <button onClick={() => { setMenuOpen(false); handleLogout(); }} className="text-red-700 hover:text-red-700 text-left transition-colors">
              {t('common.logout')}
            </button>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Contenu principal */}
      <div className="flex-1 p-3 md:p-6 lg:p-8 bg-gray-50 overflow-x-auto min-h-screen">
        <div className="max-w-7xl mx-auto w-full">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">{t('staff.title')}</h1>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-4 md:px-6 py-2 rounded-lg font-medium transition-colors text-sm md:text-base"
            >
              {showCreateForm ? t('common.cancel') : t('staff.create')}
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {success && !showPasswordModal && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-700">{success}</p>
            </div>
          )}

          {/* Formulaire de création */}
          {showCreateForm && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 bg-white p-4 md:p-6 rounded-lg shadow-md"
            >
              <h2 className="text-lg md:text-xl font-semibold mb-4">{t('staff.createTitle')}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.nom}
                      onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Prénom *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.prenom}
                      onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.telephone}
                      onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rôle *
                  </label>
                  <select
                    required
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="manager">Manager</option>
                    <option value="chef_protocole">Chef Protocole</option>
                    <option value="protocole">Protocole</option>
                  </select>
                  <p className="mt-1 text-xs text-gray-500">
                    Manager: Gère et envoie les billets | Chef Protocole: Voit les invités et réunions | Protocole: Scanne uniquement les billets
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg font-medium transition-colors text-sm md:text-base"
                >
                  Créer l'utilisateur
                </button>
              </form>
            </motion.div>
          )}

          {/* Formulaire d'édition */}
          {showEditForm && editingUser && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 bg-white p-4 md:p-6 rounded-lg shadow-md"
            >
              <h2 className="text-lg md:text-xl font-semibold mb-4">{t('staff.editTitle')}</h2>
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom
                    </label>
                    <input
                      type="text"
                      value={editFormData.nom}
                      onChange={(e) => setEditFormData({ ...editFormData, nom: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Laisser vide pour ne pas modifier"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Prénom
                    </label>
                    <input
                      type="text"
                      value={editFormData.prenom}
                      onChange={(e) => setEditFormData({ ...editFormData, prenom: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Laisser vide pour ne pas modifier"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={editFormData.email}
                      onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Laisser vide pour ne pas modifier"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={editFormData.telephone}
                      onChange={(e) => setEditFormData({ ...editFormData, telephone: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Laisser vide pour ne pas modifier"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rôle
                  </label>
                  <select
                    value={editFormData.role}
                    onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Laisser vide pour ne pas modifier</option>
                    <option value="manager">Manager</option>
                    <option value="chef_protocole">Chef Protocole</option>
                    <option value="protocole">Protocole</option>
                  </select>
                </div>

                {/* Section régénération de mot de passe */}
                <div className="border-t border-gray-200 pt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mot de passe
                  </label>
                  <button
                    type="button"
                    onClick={handleRegeneratePassword}
                    disabled={regeneratingPassword}
                    className="w-full bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {regeneratingPassword ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                        <span>Génération...</span>
                      </>
                    ) : (
                      <>
                        <span>🔄</span>
                        <span>Régénérer le mot de passe</span>
                      </>
                    )}
                  </button>
                  {newPassword && (
                    <div className="mt-3 bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3 md:p-4">
                      <p className="text-xs md:text-sm text-gray-600 mb-2">⚠️ Nouveau mot de passe généré:</p>
                      <p className="font-mono text-base md:text-lg font-bold text-gray-800 break-all">{newPassword}</p>
                      <div className="mt-3">
                        {shareButtons(editingUser, newPassword, 'regen')}
                      </div>
                      <p className="text-xs text-red-600 mt-2 font-semibold">
                        ⚠️ IMPORTANT: Notez ce mot de passe ! Il ne sera plus affiché après fermeture.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg font-medium transition-colors text-sm md:text-base"
                  >
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditForm(false);
                      setEditingUser(null);
                      setNewPassword(null);
                      setError('');
                    }}
                    className="flex-1 bg-gray-400 hover:bg-gray-500 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg font-medium transition-colors text-sm md:text-base"
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* Liste des utilisateurs */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="p-4 md:p-6 border-b border-gray-200">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg md:text-xl font-semibold">{t('staff.created')}</h2>
                {!loading ? (
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-sm font-semibold text-blue-800">
                    {staffUsers.length > 1
                      ? t('staff.countPlural', { n: staffUsers.length })
                      : t('staff.count', { n: staffUsers.length })}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-gray-500">{t('staff.shareNote')}</p>
              {staffUsers.length > 0 ? (
                <input
                  type="search"
                  value={userQuery}
                  onChange={(event) => setUserQuery(event.target.value)}
                  placeholder={t('staff.search')}
                  className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              ) : null}
            </div>
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
                <p className="mt-4 text-gray-600">{t('common.loading')}</p>
              </div>
            ) : staffUsers.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <p>{t('staff.empty')}</p>
              </div>
            ) : visibleUsers.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <p>{t('staff.noResult')}</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {visibleUsers.map((user) => (
                  <article key={user._id} className="p-4 md:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-gray-900">{user.prenom} {user.nom}</h3>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            user.role === 'manager' ? 'bg-blue-100 text-blue-800' :
                            user.role === 'chef_protocole' ? 'bg-purple-100 text-purple-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {t(`role.${user.role}`)}
                          </span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${user.actif === false ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'}`}>
                            {user.actif === false ? t('common.inactive') : t('common.active')}
                          </span>
                        </div>
                        <p className="mt-1 break-all text-sm text-gray-600">{user.email}</p>
                        <p className="text-sm text-gray-500">
                          {user.telephone || '—'} · {t('staff.createdOn')} {new Date(user.createdAt).toLocaleDateString(locale)}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium uppercase tracking-wide text-gray-400">{t('staff.password')}</span>
                          {visiblePassword(user) ? (
                            <>
                              <span className="font-mono text-sm text-gray-800 break-all">
                                {revealedPasswords[user._id]
                                  ? visiblePassword(user)
                                  : maskPassword(visiblePassword(user))}
                              </span>
                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(user._id)}
                                className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs text-gray-700 hover:bg-gray-50"
                              >
                                {revealedPasswords[user._id] ? t('staff.hide') : t('staff.show')}
                              </button>
                            </>
                          ) : (
                            <span className="text-sm text-amber-800">{t('staff.passwordHidden')}</span>
                          )}
                        </div>
                        {passwordStamp(user) ? (
                          <p className={`mt-2 rounded-lg px-3 py-2 text-sm ${passwordStamp(user).origin === 'user' ? 'border border-amber-300 bg-amber-50 text-amber-950' : 'bg-gray-50 text-gray-600'}`}>
                            <span className="font-medium">{passwordStamp(user).origin === 'user' ? t('staff.byUser') : t('staff.byAdmin')}</span>
                            {passwordStamp(user).when ? <span className="mt-0.5 block text-xs">{passwordStamp(user).when}</span> : null}
                          </p>
                        ) : null}
                        <div className="mt-3">
                          {shareButtons(user, visiblePassword(user), user._id)}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 lg:w-36 lg:flex-col">
                        <button
                          type="button"
                          onClick={() => toggleStaff(user)}
                          className="rounded-lg border border-rose-300 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-500 hover:text-white"
                        >
                          {user.actif === false ? t('admin.activate') : t('admin.deactivate')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(user)}
                          className="rounded-lg border border-blue-300 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                        >
                          {t('staff.edit')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(user)}
                          className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                        >
                          {t('common.delete')}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-md overflow-hidden mt-6">
            <div className="p-4 md:p-6 border-b border-gray-200">
              <h2 className="text-lg md:text-xl font-semibold">{t('staff.history')}</h2>
              <p className="text-sm text-gray-500">{t('staff.historyHint')}</p>
            </div>
            {loginLogs.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">{t('staff.noHistory')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-rose-500 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left">{t('admin.when')}</th>
                      <th className="px-4 py-3 text-left">{t('admin.author')}</th>
                      <th className="px-4 py-3 text-left">{t('admin.action')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loginLogs.map((log) => (
                      <tr key={log._id} className="border-t border-gray-100">
                        <td className="px-4 py-3">{new Date(log.createdAt).toLocaleString(locale)}</td>
                        <td className="px-4 py-3">{log.actorEmail || '—'}</td>
                        <td className="px-4 py-3">{t(`audit.${log.action}`)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Blog droit */}
      <div className="hidden xl:block shrink-0 self-stretch">
        <BlogRight />
      </div>

      {/* Modal pour afficher le mot de passe généré */}
      {showPasswordModal && newUserInfo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-4 md:p-8 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-xl md:text-2xl font-bold mb-4 text-green-600">✅ Utilisateur créé avec succès !</h3>
            <div className="space-y-4 mb-6">
              <div>
                <p className="text-xs md:text-sm text-gray-600">Nom complet:</p>
                <p className="font-semibold text-sm md:text-base">{newUserInfo.prenom} {newUserInfo.nom}</p>
              </div>
              <div>
                <p className="text-xs md:text-sm text-gray-600">Email:</p>
                <p className="font-semibold text-sm md:text-base break-all">{newUserInfo.email}</p>
              </div>
              <div>
                <p className="text-xs md:text-sm text-gray-600">Rôle:</p>
                <p className="font-semibold capitalize text-sm md:text-base">{newUserInfo.role}</p>
              </div>
              <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3 md:p-4">
                <p className="text-xs md:text-sm text-gray-600 mb-2">⚠️ Mot de passe généré:</p>
                <p className="font-mono text-base md:text-lg font-bold text-gray-800 break-all">{newUserInfo.password}</p>
                <div className="mt-3">
                  {shareButtons(newUserInfo, newUserInfo.password, 'created')}
                </div>
                <p className="text-xs text-red-600 mt-2 font-semibold">
                  ⚠️ IMPORTANT: Notez ce mot de passe ! Il ne sera plus affiché.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setShowPasswordModal(false);
                setNewUserInfo(null);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg font-medium transition-colors text-sm md:text-base"
            >
              Fermer
            </button>
          </motion.div>
        </div>
      )}

      {/* Modal de confirmation de suppression */}
      {showDeleteConfirm && userToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-4 md:p-8 max-w-md w-full mx-4"
          >
            <h3 className="text-lg md:text-xl font-bold mb-4 text-red-600">⚠️ Confirmer la suppression</h3>
            <p className="mb-6 text-sm md:text-base text-gray-700">
              Êtes-vous sûr de vouloir supprimer l'utilisateur <strong>{userToDelete.prenom} {userToDelete.nom}</strong> ? Cette action est irréversible.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={confirmDelete}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg font-medium transition-colors text-sm md:text-base"
              >
                Supprimer
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setUserToDelete(null);
                }}
                className="flex-1 bg-gray-400 hover:bg-gray-500 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg font-medium transition-colors text-sm md:text-base"
              >
                {t('common.cancel')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default Administration;
