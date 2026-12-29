export const actorStamp = (user) => ({
  name: `${user?.prenom || ''} ${user?.nom || ''}`.trim() || user?.email || null,
  role: user?.role || null,
});
