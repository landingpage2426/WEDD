import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { FiEdit2, FiTrash2, FiDownload, FiEye, FiCheckSquare, FiSquare } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import { ImSpinner8 } from 'react-icons/im';
import axios from 'axios';
import { handleWhatsAppShare } from '../utils/HandleWhatsAppShare';
import { handleDownload } from '../utils/HandleDownload';
import { handleSendEmail } from '../utils/HandleSendEmail';
import { FiMail } from 'react-icons/fi';
import { formatInviteDisplayName, getInvitePersonCount, getInvitePhotoUrl, isCouple } from '../utils/invitePeople';
import BilletPreview from './BilletPreview';
import GuestDetails from './GuestDetails';
import { useI18n } from '../i18n/I18nContext';

function Table({ invites, apiUrl, onEditInvite, handleDeleteInvite, userRole, onInviteUpdated }) {
  const { t, locale } = useI18n();
  const [loadingStates, setLoadingStates] = useState({});
  const [expandedRow, setExpandedRow] = useState(null);
  const [previewInvite, setPreviewInvite] = useState(null);
  const [confirmBilletInvite, setConfirmBilletInvite] = useState(null);
  const canManageBillet = userRole === 'client' || userRole === 'manager';
  const toggleRowExpand = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };
  const [sendEmailMessage ,setSendEmailMessage] = useState("");

  const askToggleBilletEnvoye = (event, invite) => {
    event.stopPropagation();
    if (!canManageBillet || loadingStates[invite._id] === 'billet') return;
    setConfirmBilletInvite(invite);
  };

  const confirmToggleBilletEnvoye = async () => {
    const invite = confirmBilletInvite;
    if (!invite) return;

    setLoadingStates((prev) => ({ ...prev, [invite._id]: 'billet' }));
    try {
      const token = localStorage.getItem('token');
      const response = await axios.patch(
        `${apiUrl}/api/invites/${invite._id}/billet-envoye`,
        { billetEnvoye: !invite.billetEnvoye },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }
      );
      onInviteUpdated?.(response.data.invite);
      setConfirmBilletInvite(null);
    } catch (err) {
      console.error(err);
      alert("Impossible de mettre à jour l'envoi du billet");
    } finally {
      setLoadingStates((prev) => ({ ...prev, [invite._id]: null }));
    }
  };


  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 shadow-sm">
      <div className="space-y-3 bg-rose-50/40 p-3 md:hidden">
        {invites.length > 0 ? invites.map((invite) => (
          <article key={invite._id} className="rounded-2xl border border-rose-100 bg-white p-3 shadow-sm">
            <button
              type="button"
              onClick={() => toggleRowExpand(invite._id)}
              className="flex w-full items-center gap-3 text-left"
            >
              <img
                className="h-11 w-11 shrink-0 rounded-full object-cover"
                src={getInvitePhotoUrl(invite, apiUrl)}
                alt={formatInviteDisplayName(invite)}
                onError={(e) => {
                  e.target.src = `https://ui-avatars.com/api/?name=${invite.nom} ${invite.prenom}&background=random`;
                }}
              />
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-semibold text-slate-900">{formatInviteDisplayName(invite)}</span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  {invite.nomTable ? `Table ${invite.nomTable}` : 'Table à définir'}
                  {isCouple(invite) ? ' · 2 pers.' : ''}
                </span>
              </span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                invite.status === 'P' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {invite.status === 'P' ? 'Présent' : 'Absent'}
              </span>
            </button>

            {expandedRow === invite._id && (
              <div className="mt-3 space-y-3">
                <GuestDetails invite={invite} apiUrl={apiUrl} t={t} locale={locale} />
                {(userRole === 'client' || userRole === 'manager') && (
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => onEditInvite(invite)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700">Modifier</button>
                    <button type="button" onClick={() => handleDeleteInvite(invite._id)} className="rounded-xl border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700">Supprimer</button>
                    <button type="button" onClick={(e) => askToggleBilletEnvoye(e, invite)} className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700">
                      {invite.billetEnvoye ? 'Billet envoyé' : 'Marquer comme envoyé'}
                    </button>
                    <button type="button" onClick={() => setPreviewInvite(invite)} className="rounded-xl bg-amber-700 px-3 py-2 text-sm font-medium text-white">Aperçu</button>
                    <button type="button" onClick={() => handleDownload(invite._id, invites, setLoadingStates)} className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white">PDF</button>
                    <button type="button" onClick={() => handleWhatsAppShare(invite, apiUrl, setLoadingStates)} className="rounded-xl bg-green-600 px-3 py-2 text-sm font-medium text-white">WhatsApp</button>
                    <button type="button" onClick={() => handleSendEmail(invite, apiUrl, setLoadingStates, setSendEmailMessage)} className="rounded-xl bg-purple-600 px-3 py-2 text-sm font-medium text-white">Email</button>
                  </div>
                )}
              </div>
            )}
          </article>
        )) : (
          <p className="px-2 py-6 text-center text-sm text-slate-500">Aucun invité trouvé</p>
        )}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-blue-600">
            <tr>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Invité
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider hidden sm:table-cell">
                ID
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider hidden md:table-cell">
                Contact
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Statut
              </th>
              <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-white uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {invites.length > 0 ? (
              invites.map((invite) => (
                <React.Fragment key={invite._id}>
                  <tr 
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => toggleRowExpand(invite._id)}
                  >
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <img
                            className="h-10 w-10 rounded-full object-cover"
                            src={getInvitePhotoUrl(invite, apiUrl)}
                            alt={`${invite.nom} ${invite.prenom}`}
                            onError={(e) => {
                              e.target.src = `https://ui-avatars.com/api/?name=${invite.nom} ${invite.prenom}&background=random`;
                            }}
                          />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {formatInviteDisplayName(invite)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {isCouple(invite) && (
                              <span className="mr-2 inline-flex items-center rounded-full bg-pink-100 px-2 py-0.5 text-xs font-semibold text-pink-700">
                                {getInvitePersonCount(invite)} pers.
                              </span>
                            )}
                            {invite.nomTable && `Table: ${invite.nomTable}`}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 hidden sm:table-cell">
                      {invite.inviteId}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 hidden md:table-cell">
                      <div>+237 {invite.telephone}</div>
                      <div>{invite.nomTable && `Table ${invite.nomTable}`}</div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          invite.status === 'P' 
                            ? 'bg-green-100 text-green-800' 
                            : invite.status === 'A' 
                              ? 'bg-red-100 text-red-800' 
                              : 'bg-blue-100 text-blue-800'
                        }`}>
                          {invite.status === 'P' ? 'Confirmé' : invite.status === 'A' ? 'Absent' : 'En attente'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => askToggleBilletEnvoye(e, invite)}
                          disabled={!canManageBillet || loadingStates[invite._id] === 'billet'}
                          title={canManageBillet ? 'Cliquer pour cocher ou décocher' : 'Billet envoyé ou non'}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                            invite.billetEnvoye
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-100 text-gray-600'
                          } ${canManageBillet ? 'hover:opacity-80' : 'cursor-default'}`}
                        >
                          {loadingStates[invite._id] === 'billet' ? (
                            <ImSpinner8 className="animate-spin" size={12} />
                          ) : invite.billetEnvoye ? (
                            <FiCheckSquare size={14} />
                          ) : (
                            <FiSquare size={14} />
                          )}
                          {invite.billetEnvoye ? 'Billet envoyé' : 'Non envoyé'}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        {(userRole === 'client' || userRole === 'manager') && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditInvite(invite);
                              }}
                              className="text-blue-600 hover:text-blue-900 p-1"
                              title="Modifier"
                            >
                              <FiEdit2 size={18} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteInvite(invite._id);
                              }}
                              className="text-red-600 hover:text-red-900 p-1"
                              title="Supprimer"
                            >
                              <FiTrash2 size={18} />
                            </button>
                          </>
                        )}
                        {(userRole === 'chef_protocole' || userRole === 'protocole') && (
                          <span className="text-gray-400 text-xs">Lecture seule</span>
                        )}
                      </div>
                    </td>
                  </tr>
                  
                  {expandedRow === invite._id && (
                    <motion.tr 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-rose-50/60"
                    >
                      <td colSpan="5" className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        {sendEmailMessage && (
                          <div className="mb-4 p-3 bg-green-100 text-green-800 rounded">
                            {sendEmailMessage}
                          </div>
                        )}
                        <div className="space-y-4">
                          <GuestDetails invite={invite} apiUrl={apiUrl} t={t} locale={locale} />
                          <div>
                            {(userRole === 'client' || userRole === 'manager') && (
                              <div className="flex flex-wrap gap-2">
                                <button
                                  onClick={(e) => askToggleBilletEnvoye(e, invite)}
                                  disabled={loadingStates[invite._id] === 'billet'}
                                  className={`inline-flex items-center px-3 py-1.5 border text-xs font-medium rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                                    invite.billetEnvoye
                                      ? 'border-emerald-600 text-white bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500'
                                      : 'border-gray-400 text-gray-700 bg-white hover:bg-gray-50 focus:ring-gray-400'
                                  }`}
                                >
                                  {loadingStates[invite._id] === 'billet' ? (
                                    <ImSpinner8 className="animate-spin mr-2" />
                                  ) : invite.billetEnvoye ? (
                                    <FiCheckSquare className="mr-2" />
                                  ) : (
                                    <FiSquare className="mr-2" />
                                  )}
                                  {invite.billetEnvoye ? 'Billet envoyé' : 'Marquer comme envoyé'}
                                </button>
                                <button
                                  onClick={() => setPreviewInvite(invite)}
                                  className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-amber-700 hover:bg-amber-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-600"
                                >
                                  <FiEye className="mr-2" />
                                  Aperçu
                                </button>
                                <button
                                  onClick={() => handleDownload(invite._id,invites,setLoadingStates)}
                                  disabled={loadingStates[invite._id]}
                                  className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                >
                                  {loadingStates[invite._id] === 'pdf' ? (
                                    <ImSpinner8 className="animate-spin mr-2" />
                                  ) : (
                                    <FiDownload className="mr-2" />
                                  )}
                                  Télécharger PDF
                                </button>
                                <button
                                  onClick={() => handleWhatsAppShare(invite,apiUrl,setLoadingStates)}
                                  disabled={loadingStates[invite._id]}
                                  className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                                >
                                  {loadingStates[invite._id] === 'whatsapp' ? (
                                    <ImSpinner8 className="animate-spin mr-2" />
                                  ) : (
                                    <FaWhatsapp className="mr-2" />
                                  )}
                                  Envoyer par WhatsApp
                                </button>
                                
                                <button
                                    onClick={() => handleSendEmail(invite, apiUrl, setLoadingStates,setSendEmailMessage)}
                                    disabled={loadingStates[invite._id] === 'email'}
                                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
                                  >
                                    {loadingStates[invite._id] === 'email' ? (
                                      <ImSpinner8 className="animate-spin mr-2" />
                                    ) : (
                                      <FiMail className="mr-2" />
                                    )}
                                    Envoyer Email
                                  </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </motion.tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="px-4 py-6 text-center text-gray-500">
                  Aucun invité trouvé
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {previewInvite && (
        <BilletPreview
          invite={previewInvite}
          onClose={() => setPreviewInvite(null)}
          onDownload={() => handleDownload(previewInvite._id, invites, setLoadingStates)}
          downloading={loadingStates[previewInvite._id] === 'pdf'}
        />
      )}
      {confirmBilletInvite && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirmBilletInvite(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-billet-title"
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-billet-title" className="mb-3 text-lg font-bold text-gray-800">
              Confirmer l’envoi du billet
            </h2>
            <p className="mb-6 text-gray-600">
              {confirmBilletInvite.billetEnvoye
                ? `Marquer le billet de ${formatInviteDisplayName(confirmBilletInvite)} comme non envoyé ?`
                : `Confirmer que le billet a bien été envoyé à ${formatInviteDisplayName(confirmBilletInvite)} ?`}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmBilletInvite(null)}
                className="rounded-lg px-4 py-2 text-gray-700 hover:bg-gray-100"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmToggleBilletEnvoye}
                disabled={loadingStates[confirmBilletInvite._id] === 'billet'}
                className={`rounded-lg px-4 py-2 text-white ${
                  confirmBilletInvite.billetEnvoye
                    ? 'bg-gray-600 hover:bg-gray-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                } disabled:opacity-60`}
              >
                {loadingStates[confirmBilletInvite._id] === 'billet' ? (
                  <span className="inline-flex items-center">
                    <ImSpinner8 className="mr-2 animate-spin" />
                    Validation…
                  </span>
                ) : confirmBilletInvite.billetEnvoye ? (
                  'Oui, marquer non envoyé'
                ) : (
                  'Oui, confirmer'
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default Table;