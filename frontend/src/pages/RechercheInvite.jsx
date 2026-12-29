
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BlogRight from "../components/BlogRight";
import NavLink from "../components/NavLink";
import logo from "../assets/img/logo.png";
import axios from "axios";
import { Html5Qrcode } from "html5-qrcode";
import { AnimatePresence, motion } from "framer-motion";
import Countdown from "../components/Countdown";
import loadingImage from "../assets/img/load.png";
import { useI18n } from "../i18n/I18nContext";
import { countInvitePeople, countInvitePeopleByStatus } from "../utils/invitePeople";

const extractInviteId = (decodedText) => {
  try {
    const url = new URL(decodedText);
    const parts = url.pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] || String(decodedText).trim();
  } catch {
    const text = String(decodedText).trim();
    const match = text.match(/(\d{4,})\s*$/);
    return match ? match[1] : text;
  }
};

const RechercheInvite = () => {
  const { t } = useI18n();
  const [invitesList, setInvitesList] = useState([]);
  const [inputId, setInputId] = useState("");
  const [error, setError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const apiUrl = import.meta.env.VITE_API_URL;
  const navigate = useNavigate();
  const scannerRef = useRef(null);

  //  Déconnexion
  const handleLogout = async () => {
    try {
      localStorage.removeItem("token");
      await axios.post(`${apiUrl}/api/logout`, {}, {
        headers: { 'Content-Type': 'application/json' }
      });
      navigate('/');
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      alert("Erreur lors de la déconnexion");
    }
  };

  //  Récupération des invités
  const invites = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${apiUrl}/api/invites`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      });
      return response.data.invites || [];
    } catch (error) {
      console.error("Erreur lors de la récupération des Invités:", error);
      return [];
    }
  };

  useEffect(() => {
    const fetchInvites = async () => {
      const data = await invites();
      setInvitesList(data);
    };
    fetchInvites();
    const timer = window.setInterval(fetchInvites, 5000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        await axios.get(`${apiUrl}/api/profil`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (err) {
        if (err.response?.data?.code !== 'ACCOUNT_DISABLED') return;
        if (scannerRef.current) {
          scannerRef.current.stop().catch(() => {});
          scannerRef.current = null;
        }
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [apiUrl]);



const handleSubmit = async (e) => {
  e.preventDefault();
  if (verifying) return;

  const found = invitesList.find(
    (invite) => String(invite.inviteId).trim() === inputId.trim()
  );

  if (!found) {
    setError({ text: "Identifiant inconnu", color: "red" });
    return;
  }

  setError(null);
  setVerifying(true);
  try {
    const token = localStorage.getItem("token");
    
    // Vérifier d'abord si le billet est valide
    const getInviteResponse = await axios.get(`${apiUrl}/api/invites/${found.inviteId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });

    const isDatePassed = getInviteResponse.data.isDatePassed || false;
    if (isDatePassed) {
      setError({ 
        text: "⛔ Ce billet n'est plus valide. La date du mariage est déjà passée.", 
        color: "red" 
      });
      return;
    }

    const response = await axios.post(
      `${apiUrl}/api/invites/${found.inviteId}/presence`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: true,
      }
    );

    const { dejaPresent, message, invite, isDatePassed: datePassedInResponse } = response.data;

    if (datePassedInResponse) {
      setError({ 
        text: "⛔ Ce billet n'est plus valide. La date du mariage est déjà passée.", 
        color: "red" 
      });
      return;
    }

    navigate(`/invites/${found.inviteId}`, {
      state: {
        invite,
        message,
        dejaPresent,
        color: dejaPresent ? "red" : "green",
      },
    });
  } catch (err) {
    console.error("Erreur présence :", err);
    if (err.response?.data?.code === 'ACCOUNT_DISABLED') return;
    if (err.response?.data?.isDatePassed) {
      setError({ 
        text: "⛔ Ce billet n'est plus valide. La date du mariage est déjà passée.", 
        color: "red" 
      });
    } else {
      setError({ text: "Erreur lors de l'enregistrement de la présence.", color: "red" });
    }
  } finally {
    setVerifying(false);
  }
};




const startScanner = () => {
  setError(null);
  if (isScanning || verifying) return;
  setIsScanning(true);
};

const stopScanner = async () => {
  const instance = scannerRef.current;
  if (instance) {
    try {
      await instance.stop();
      await instance.clear();
    } catch (_err) {
      /* déjà arrêté */
    }
    scannerRef.current = null;
  }
  setIsScanning(false);
};

useEffect(() => {
  if (!isScanning) return undefined;

  let cancelled = false;
  let html5QrCode;

  const handleDecoded = async (decodedText) => {
    if (cancelled) return;
    cancelled = true;
    setVerifying(true);
    try {
      if (html5QrCode) {
        await html5QrCode.stop();
        await html5QrCode.clear();
      }
    } catch (_err) {
      /* déjà arrêté */
    }
    scannerRef.current = null;
    setIsScanning(false);

    try {
      const inviteId = extractInviteId(decodedText);
      const token = localStorage.getItem('token');
      const getInviteResponse = await axios.get(`${apiUrl}/api/invites/${inviteId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        withCredentials: true,
      });

      const invite = getInviteResponse.data.invite;
      const isDatePassed = getInviteResponse.data.isDatePassed || false;

      if (isDatePassed) {
        setError({
          text: "⛔ Ce billet n'est plus valide. La date du mariage est déjà passée.",
          color: 'red',
        });
        return;
      }

      const response = await axios.post(
        `${apiUrl}/api/invites/${inviteId}/presence`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          withCredentials: true,
        }
      );

      const { dejaPresent, message, isDatePassed: datePassedInResponse } = response.data;

      if (datePassedInResponse) {
        setError({
          text: "⛔ Ce billet n'est plus valide. La date du mariage est déjà passée.",
          color: 'red',
        });
        return;
      }

      navigate(`/invites/${inviteId}`, {
        state: {
          invite,
          message,
          dejaPresent,
          color: dejaPresent ? 'red' : 'green',
        },
      });
    } catch (err) {
      console.error('❌ Erreur lors du scan :', err);
      if (err.response?.data?.code === 'ACCOUNT_DISABLED') return;
      if (err.response?.status === 403) {
        setError({ text: '⛔ Ce QR Code ne vous appartient pas.', color: 'red' });
      } else if (err.response?.status === 401) {
        setError({ text: '🔐 Vous devez être connecté pour scanner.', color: 'red' });
      } else {
        setError({ text: '❌ QR Code invalide ou erreur serveur', color: 'red' });
      }
    } finally {
      setVerifying(false);
    }
  };

  const timer = window.setTimeout(async () => {
    const el = document.getElementById('scanner');
    if (!el) {
      setError({ text: 'Zone de scan introuvable. Réessaie.', color: 'red' });
      setIsScanning(false);
      return;
    }

    html5QrCode = new Html5Qrcode('scanner');
    scannerRef.current = html5QrCode;
    const config = { fps: 10, qrbox: { width: 220, height: 220 } };

    try {
      await html5QrCode.start({ facingMode: 'environment' }, config, handleDecoded);
    } catch (_firstError) {
      try {
        await html5QrCode.start({ facingMode: 'user' }, config, handleDecoded);
      } catch (err) {
        console.error('Erreur démarrage scanner :', err);
        if (!cancelled) {
          setError({
            text: "Impossible d'ouvrir la caméra. Autorise l'accès à la caméra dans le navigateur.",
            color: 'red',
          });
          setIsScanning(false);
        }
      }
    }
  }, 200);

  return () => {
    cancelled = true;
    window.clearTimeout(timer);
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
    }
  };
}, [isScanning, apiUrl, navigate]);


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
            <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.dashboard')}</Link>
            <Link to="/liste-reunions" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.meetings')}</Link>
            <Link to="/ajout-invite" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.addGuest')}</Link>
            <Link to="/recherche-invite" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.searchGuest')}</Link>
            <Link to="/profil" onClick={() => setMenuOpen(false)} className="hover:text-blue-200 transition-colors">{t('nav.profile')}</Link>
            <button onClick={() => { setMenuOpen(false); handleLogout(); }} className="text-red-700 hover:text-red-700 text-left transition-colors">
              {t('common.logout')}
            </button>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* ---- CONTENU PRINCIPAL ---- */}
      <div className="flex-1 bg-[#FAFAFA] flex items-start justify-center p-4 md:items-center">
        <div className="bg-white shadow-lg p-5 md:p-8 rounded-2xl w-full max-w-md flex flex-col items-center text-center">
          <h2 className="mb-4 text-xl font-semibold tracking-tight text-slate-900">{t('guest.enterId')}</h2>

          <div className="mb-6 grid w-full grid-cols-3 gap-2">
            <div className="rounded-xl bg-slate-50 px-2 py-3">
              <p className="text-2xl font-bold text-slate-900">{countInvitePeople(invitesList)}</p>
              <p className="mt-1 text-xs font-medium text-slate-500">{t('guest.expected')}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-2 py-3">
              <p className="text-2xl font-bold text-emerald-700">{countInvitePeopleByStatus(invitesList, 'P')}</p>
              <p className="mt-1 text-xs font-medium text-emerald-700">{t('dashboard.present')}</p>
            </div>
            <div className="rounded-xl bg-rose-50 px-2 py-3">
              <p className="text-2xl font-bold text-rose-700">
                {Math.max(0, countInvitePeople(invitesList) - countInvitePeopleByStatus(invitesList, 'P'))}
              </p>
              <p className="mt-1 text-[11px] font-medium leading-tight text-rose-700">{t('guest.remaining')}</p>
            </div>
          </div>

          <form className="w-full" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-4 mb-4">
              <input
                type="text"
                placeholder={t('guest.id')}
                className="w-full p-3 text-base border border-[#C6C6C6] rounded-lg"
                value={inputId}
                onChange={(e) => {
                  setInputId(e.target.value);
                  setError(null);
                }}
              />
            </div>
            <button
              type="submit"
              disabled={verifying}
              className="w-full bg-[#016CEC] font-bold text-white px-6 py-3 rounded-lg hover:bg-[#0156BC] disabled:opacity-60"
            >
              {verifying ? "VÉRIFICATION..." : "CHERCHER"}
            </button>
          </form>

          <button
            type="button"
            onClick={isScanning ? stopScanner : startScanner}
            disabled={verifying}
            className={`mt-4 w-full font-bold text-white px-6 py-3 rounded-lg disabled:opacity-60 ${
              isScanning ? 'bg-gray-600 hover:bg-gray-700' : 'bg-green-600 hover:bg-green-800'
            }`}
          >
            {isScanning ? 'Fermer le scan' : '📷 Scanner un QR Code'}
          </button>

          {error && error.text && (
          <div className="mt-4">
            <span className={`font-bold ${error.color === "red" ? "text-red-600" : "text-green-600"}`}>
              {error.text}
            </span>
          </div>
)}


          {isScanning && (
            <div id="scanner" className="mt-6 w-full min-h-[240px] h-60 overflow-hidden rounded-md bg-gray-100 shadow-inner" />
          )}
        </div>
      </div>

      {/* ---- NAV DROIT ---- */}
      <div className="hidden xl:block shrink-0 self-stretch">
        <BlogRight />
      </div>

      {verifying && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/55">
          <img src={loadingImage} alt="Chargement" className="mb-4 h-14 w-14 animate-spin" />
          <p className="text-lg font-semibold text-white">Vérification du billet…</p>
          <p className="mt-1 text-sm text-white/80">Recherche en cours, veuillez patienter</p>
        </div>
      )}
    </div>
  );
};

export default RechercheInvite;
