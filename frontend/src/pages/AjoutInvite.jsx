import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NavLink from '../components/NavLink';
import BlogRight from '../components/BlogRight';
import logo from "../assets/img/logo.png"
import axios from 'axios';
import { AnimatePresence, motion } from 'framer-motion';
import Countdown from '../components/Countdown';
import { isCouple, getBilletCharsRemaining, limitBilletField, MAX_BILLET_LINE_CHARS, getKnownTableNames } from '../utils/invitePeople';
import TableOccupancyHint from '../components/TableOccupancyHint';
import useTableOccupancy from '../hooks/useTableOccupancy';
import { useI18n } from '../i18n/I18nContext';

function AjoutInvite({ onClose }) {
  const { t } = useI18n();
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email,setEmail] = useState('');
  const [nomTable, setNomTable] = useState('');
  const [titre, setTitre] = useState('');
  const [status, setStatus] = useState('A');
  const [image, setImage] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const navigate = useNavigate();
  const apiUrl = import.meta.env.VITE_API_URL;
  const billetRemaining = getBilletCharsRemaining(prenom, nom, titre);
  const { invites, tables } = useTableOccupancy();
  const knownTables = getKnownTableNames(invites, tables);

const handleLogout = async () => {
    try {
      // Supprimer le token (localStorage ou sessionStorage selon ton app)
      localStorage.removeItem('token');

      // Appel de l'API de déconnexion (pas strictement nécessaire, mais bon pour les logs côté serveur)
      await axios.post(`${import.meta.env.VITE_API_URL}/api/logout`, {}, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      // Redirection vers la page de connexion
      navigate('/');
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      alert("Erreur lors de la déconnexion");
    }
  }

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmitInvite = async (e) => {
  e.preventDefault();
  setSubmitError('');

  const nextErrors = {};
  if (!titre) nextErrors.titre = 'La civilité est obligatoire.';
  if (!nom.trim()) nextErrors.nom = 'Le nom est obligatoire.';
  if (!isCouple(titre) && !prenom.trim()) nextErrors.prenom = 'Le prénom est obligatoire.';
  if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    nextErrors.email = 'Veuillez saisir un email valide.';
  }

  if (Object.keys(nextErrors).length > 0) {
    setErrors(nextErrors);
    setSubmitError('Veuillez remplir tous les champs obligatoires.');
    return;
  }

  setErrors({});

  try {
    const formData = new FormData();
    formData.append('titre', titre);
    formData.append('nom', nom);
    formData.append('prenom', isCouple(titre) ? (prenom.trim() || '-') : prenom);
    formData.append('telephone', telephone);
    formData.append('email', email);
    formData.append('nomTable', nomTable);
    formData.append('status', status);
    if (image) {
      formData.append('image', image);
    }

    const token = localStorage.getItem('token');

    await axios.post(`${apiUrl}/api/invite`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data'
      },
      withCredentials: true
    });

    navigate('/dashboard');
    
    if (onClose) onClose();

  } catch (error) {
    if (error.response) {
      setSubmitError(error.response.data.message || "Erreur lors de l'ajout de l'invité.");
    } else {
      setSubmitError('Erreur réseau. Vérifiez votre connexion.');
    }
  }

};

  return (
  
<div className="flex flex-col md:flex-row min-h-screen">
      
        <div className="hidden md:block md:w-64">
          <NavLink />
        </div>

        {/* ---- MOBILE HEADER + NAVIGATION ---- */}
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
            <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">Dashboard</Link>
            <Link to="/liste-reunions" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">Réunions</Link>
            <Link to="/ajout-invite" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">Ajouter un invité</Link>
            <Link to="/recherche-invite" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">Recherche invité</Link>
            <Link to="/profil" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">Profil</Link>
            <button onClick={() => { setMenuOpen(false); handleLogout(); }} className="text-red-700 hover:text-red-700 text-left transition-colors">
              Déconnexion
            </button>
          </motion.nav>
        )}
      </AnimatePresence>

      <div className="flex-1 bg-gray-50 flex items-start justify-center p-3 sm:p-8 md:items-center">
  <motion.form
    onSubmit={handleSubmitInvite}
    className="bg-white rounded-2xl shadow-md p-5 sm:p-8 w-full max-w-3xl"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
  >
    <div className="text-center mb-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-2">{t('guest.addTitle')}</h2>
      <p className="text-gray-600">{t('guest.addHint')}</p>
    </div>

    {submitError && (
      <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
        {submitError}
      </div>
    )}

    <div className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('guest.civility')} <span className="text-red-600">*</span></label>
        <select
          value={titre}
          onChange={(e) => {
            setTitre(e.target.value);
            clearFieldError('titre');
          }}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.titre ? 'border-red-500' : 'border-gray-300'}`}
        >
          <option value="">{t('guest.selectCivility')}</option>
          <option value="M">{t('guest.mr')}</option>
          <option value="Mme">{t('guest.mrs')}</option>
          <option value="Mlle">{t('guest.miss')}</option>
          <option value="couple">{t('guest.couple')}</option>
        </select>
        {errors.titre && <p className="mt-1 text-xs font-semibold text-red-600">{errors.titre}</p>}
        {isCouple(titre) && (
          <p className="mt-2 rounded-lg bg-pink-50 px-3 py-2 text-sm font-medium text-pink-700">
            {t('guest.coupleHint')}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('guest.lastName')} <span className="text-red-600">*</span></label>
          <input
            type="text"
            placeholder="Dupont"
            value={nom}
            onChange={(e) => {
              setNom(limitBilletField(prenom, nom, titre, 'nom', e.target.value));
              clearFieldError('nom');
            }}
            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.nom ? 'border-red-500' : 'border-gray-300'}`}
          />
          {errors.nom && <p className="mt-1 text-xs font-semibold text-red-600">{errors.nom}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('guest.firstName')} {isCouple(titre) ? <span className="text-gray-400 font-normal">{t('guest.firstOptional')}</span> : <span className="text-red-600">*</span>}
          </label>
          <input
            type="text"
            placeholder="Jean"
            value={prenom}
            onChange={(e) => {
              setPrenom(limitBilletField(prenom, nom, titre, 'prenom', e.target.value));
              clearFieldError('prenom');
            }}
            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.prenom ? 'border-red-500' : 'border-gray-300'}`}
          />
          {errors.prenom && <p className="mt-1 text-xs font-semibold text-red-600">{errors.prenom}</p>}
        </div>
      </div>
      <p className={`-mt-2 text-xs font-medium ${billetRemaining <= 5 ? 'text-red-600' : 'text-gray-500'}`}>
        {t('guest.chars', { count: billetRemaining, used: MAX_BILLET_LINE_CHARS - billetRemaining, max: MAX_BILLET_LINE_CHARS })}
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('guest.phone')} <span className="text-gray-400 font-normal">{t('guest.optional')}</span></label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <span className="text-gray-500">+237</span>
              </div>
              <input
                type="tel"
                placeholder="6 12 34 56 78"
                value={telephone}
                onChange={(e) => {
                  setTelephone(e.target.value);
                  clearFieldError('telephone');
                }}
                className={`w-full pl-14 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.telephone ? 'border-red-500' : 'border-gray-300'}`}
              />
            </div>
            {errors.telephone && <p className="mt-1 text-xs font-semibold text-red-600">{errors.telephone}</p>}
          </div>
       <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-gray-400 font-normal">{t('guest.optional')}</span></label>
          <input
            type="email"
            placeholder="contact@exemple.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError('email');
            }}
            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.email ? 'border-red-500' : 'border-gray-300'}`}
          />
          {errors.email && <p className="mt-1 text-xs font-semibold text-red-600">{errors.email}</p>}
        </div>
      
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('guest.table')}</label>
        <input
          type="text"
          list="tables-connues"
          placeholder="TABLE 1"
          value={nomTable}
          onChange={(e) => setNomTable(e.target.value.toUpperCase())}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        <datalist id="tables-connues">
          {knownTables.map((table) => (
            <option key={table} value={table} />
          ))}
        </datalist>
        <TableOccupancyHint
          tableName={nomTable}
          invites={invites}
          tables={tables}
          titre={titre}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('guest.status')}</label>
        <div className="flex gap-4">
          <label className="inline-flex items-center">
            <input
              type="radio"
              className="form-radio text-blue-600"
              name="status"
              value="P"
              checked={status === "P"}
              onChange={(e) => setStatus(e.target.value)}
            />
            <span className="ml-2">{t('guest.present')}</span>
          </label>
          <label className="inline-flex items-center">
            <input
              type="radio"
              className="form-radio text-red-600"
              name="status"
              value="A"
              checked={status === "A"}
              onChange={(e) => setStatus(e.target.value)}
            />
            <span className="ml-2">{t('guest.absent')}</span>
          </label>
        </div>
        <p className="mt-1 text-xs text-gray-500">{t('guest.defaultAbsent')}</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('guest.photo')}</label>
        <div className="flex items-center gap-4">
          <label className="flex flex-col items-center justify-center w-full p-6 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer hover:bg-gray-50">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <svg className="w-8 h-8 mb-4 text-gray-500" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"/>
              </svg>
              <p className="mb-2 text-sm text-gray-500">
                <span className="font-semibold">{t('guest.upload')}</span> {t('guest.drop')}
              </p>
              <p className="text-xs text-gray-500">{image?.name || t('guest.noFile')}</p>
            </div>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => setImage(e.target.files[0])} 
              className="hidden" 
            />
          </label>
        </div>
      </div>

      <motion.button
        type="submit"
        className="w-full flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg shadow-md transition-colors"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
        {t('guest.save')}
      </motion.button>
    </div>
  </motion.form>
</div>

      {/* ---- BLOGRIGHT (droite, desktop seulement) ---- */}
      <div className="hidden xl:block shrink-0 self-stretch">
        <BlogRight />
      </div>
    </div>
  );
}

export default AjoutInvite;
