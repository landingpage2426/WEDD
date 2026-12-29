import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';
import AuditLog from '../Models/AuditLog.js';
import Invite from '../Models/Invite.js';
import User from '../Models/User.js';

let mongo;

const password = 'secret12';

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();
});

const registerClient = (email = 'client@wedd.test') =>
  request(app).post('/api/register').send({
    nom: 'Doe',
    prenom: 'Jane',
    email,
    telephone: '600000000',
    password,
    confirmPassword: password,
    dateMariage: '2027-06-01',
    lieuMariage: 'Yaounde',
    couleurSite: '#ffffff',
    themeMariage: 'or',
  });

const login = (email) =>
  request(app).post('/api/login').send({ email, password });

const createUser = async (overrides) => {
  const hashed = await bcrypt.hash(password, 10);
  return User.create({
    nom: 'Test',
    prenom: 'User',
    telephone: '611111111',
    password: hashed,
    ...overrides,
  });
};

describe('authentification', () => {
  it('connecte un client et renvoie un refresh token', async () => {
    await registerClient();
    const response = await login('client@wedd.test');

    expect(response.status).toBe(200);
    expect(response.body.token).toBeTruthy();
    expect(response.body.refreshToken).toBeTruthy();
    expect(response.body.expiresIn).toBe(15 * 60 * 1000);
  });

  it('journalise un échec de connexion', async () => {
    await registerClient();
    const response = await request(app).post('/api/login').send({
      email: 'client@wedd.test',
      password: 'mauvais',
    });

    expect(response.status).toBe(400);
    const logs = await AuditLog.find({ action: 'login_failure' });
    expect(logs.length).toBe(1);
  });

  it('refuse un compte désactivé', async () => {
    await registerClient();
    await User.updateOne({ email: 'client@wedd.test' }, { actif: false });
    const response = await login('client@wedd.test');

    expect(response.status).toBe(403);
    expect(response.body.code).toBe('ACCOUNT_DISABLED');
  });

  it('renouvelle un access token expiré', async () => {
    await registerClient();
    const session = await login('client@wedd.test');
    const response = await request(app).post('/api/refresh').send({
      refreshToken: session.body.refreshToken,
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeTruthy();
  });
});

describe('rôles', () => {
  it('refuse la liste des comptes à un visiteur', async () => {
    const response = await request(app).get('/api/users');
    expect(response.status).toBe(401);
  });

  it('refuse la liste des comptes à un client', async () => {
    await registerClient();
    const session = await login('client@wedd.test');
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${session.body.token}`);

    expect(response.status).toBe(403);
  });

  it('donne la vue par rôle à l\'administrateur', async () => {
    await registerClient();
    await createUser({
      email: 'admin@wedd.test',
      role: 'admin',
      prenom: 'Ada',
    });
    await createUser({
      email: 'proto@wedd.test',
      role: 'protocole',
      prenom: 'Paul',
    });

    const session = await login('admin@wedd.test');
    const response = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${session.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.roles).toEqual({
      admin: 1,
      client: 1,
      manager: 0,
      chef_protocole: 0,
      protocole: 1,
    });
  });

  it('empêche un protocole d\'ajouter un invité', async () => {
    const created = await registerClient();
    const client = await User.findOne({ email: 'client@wedd.test' });
    expect(created.status).toBe(201);
    await createUser({
      email: 'proto@wedd.test',
      role: 'protocole',
      createdBy: client._id,
    });

    const session = await login('proto@wedd.test');
    const response = await request(app)
      .post('/api/invite')
      .set('Authorization', `Bearer ${session.body.token}`)
      .send({ titre: 'M', nom: 'Kamga', prenom: 'Paul', status: 'A' });

    expect(response.status).toBe(403);
  });

  it('empêche un admin de se désactiver', async () => {
    const admin = await createUser({ email: 'admin@wedd.test', role: 'admin' });
    const session = await login('admin@wedd.test');
    const response = await request(app)
      .put(`/api/admin/users/${admin._id}/status`)
      .set('Authorization', `Bearer ${session.body.token}`)
      .send({ actif: false });

    expect(response.status).toBe(400);
  });
});

describe('invités', () => {
  it('ajoute un invité et enregistre sa présence', async () => {
    await registerClient();
    const session = await login('client@wedd.test');
    const created = await request(app)
      .post('/api/invite')
      .set('Authorization', `Bearer ${session.body.token}`)
      .send({ titre: 'M', nom: 'Kamga', prenom: 'Paul', telephone: '699000000', status: 'A' });

    expect(created.status).toBe(201);
    expect(created.body.invite.createdByName).toBe('Jane Doe');
    expect(created.body.invite.createdByRole).toBe('client');
    expect(created.body.invite.createdAt).toBeTruthy();

    const edited = await request(app)
      .put(`/api/edit-invite/${created.body.invite._id}`)
      .set('Authorization', `Bearer ${session.body.token}`)
      .send({ titre: 'M', nom: 'Kamga', prenom: 'Paul', telephone: '699000000', status: 'A', nomTable: 'A380' });

    expect(edited.status).toBe(200);
    expect(edited.body.invite.updatedByName).toBe('Jane Doe');
    expect(edited.body.invite.updatedByRole).toBe('client');
    expect(edited.body.invite.updatedAt).toBeTruthy();
    expect(edited.body.invite.createdByName).toBe('Jane Doe');

    const presence = await request(app)
      .post(`/api/invites/${created.body.invite.inviteId}/presence`)
      .set('Authorization', `Bearer ${session.body.token}`);

    expect(presence.status).toBe(200);
    expect(presence.body.invite.status).toBe('P');
    expect(presence.body.invite.presenceByName).toBe('Jane Doe');
    expect(presence.body.invite.presenceByRole).toBe('client');
    expect(presence.body.invite.presenceAt).toBeTruthy();

    const logs = await AuditLog.find({ action: 'presence' });
    expect(logs.length).toBe(1);

    const again = await request(app)
      .post(`/api/invites/${created.body.invite.inviteId}/presence`)
      .set('Authorization', `Bearer ${session.body.token}`);

    expect(again.status).toBe(200);
    expect(again.body.dejaPresent).toBe(true);
    expect(again.body.invite.status).toBe('P');
    expect(again.body.invite.presenceAt).toBe(presence.body.invite.presenceAt);
    expect(again.body.invite.presenceByName).toBe('Jane Doe');

    const exit = await request(app)
      .post(`/api/invites/${created.body.invite.inviteId}/presence`)
      .set('Authorization', `Bearer ${session.body.token}`)
      .send({ markAbsent: true });

    expect(exit.status).toBe(200);
    expect(exit.body.markedAbsent).toBe(true);
    expect(exit.body.invite.status).toBe('A');
    expect(exit.body.invite.exitByName).toBe('Jane Doe');
    expect(exit.body.invite.presenceByName).toBe('Jane Doe');
    const absences = await AuditLog.find({ action: 'absence' });
    expect(absences.length).toBe(1);
  });

  it('permet au protocole et au manager de faire entrer puis sortir un invité', async () => {
    await registerClient();
    const client = await User.findOne({ email: 'client@wedd.test' });
    await createUser({ email: 'manager@wedd.test', role: 'manager', createdBy: client._id });
    await createUser({ email: 'chef@wedd.test', role: 'chef_protocole', createdBy: client._id });
    await createUser({ email: 'proto@wedd.test', role: 'protocole', createdBy: client._id });
    const clientSession = await login('client@wedd.test');
    const created = await request(app)
      .post('/api/invite')
      .set('Authorization', `Bearer ${clientSession.body.token}`)
      .send({ titre: 'Mme', nom: 'Kamga', prenom: 'Paul', telephone: '699000000', status: 'A' });
    const inviteId = created.body.invite.inviteId;

    for (const email of ['manager@wedd.test', 'chef@wedd.test', 'proto@wedd.test']) {
      const session = await login(email);
      const entry = await request(app)
        .post(`/api/invites/${inviteId}/presence`)
        .set('Authorization', `Bearer ${session.body.token}`);
      expect(entry.status).toBe(200);
      expect(entry.body.invite.status).toBe('P');

      const exit = await request(app)
        .post(`/api/invites/${inviteId}/presence`)
        .set('Authorization', `Bearer ${session.body.token}`)
        .send({ markAbsent: true });
      expect(exit.status).toBe(200);
      expect(exit.body.invite.status).toBe('A');
    }
  });

  it('refuse le scan d\'un compte déjà connecté puis désactivé', async () => {
    await registerClient();
    const client = await User.findOne({ email: 'client@wedd.test' });
    await createUser({
      email: 'proto@wedd.test',
      role: 'protocole',
      createdBy: client._id,
    });
    const clientSession = await login('client@wedd.test');
    const created = await request(app)
      .post('/api/invite')
      .set('Authorization', `Bearer ${clientSession.body.token}`)
      .send({ titre: 'M', nom: 'Kamga', prenom: 'Paul', telephone: '699000000', status: 'A' });
    const session = await login('proto@wedd.test');
    await User.updateOne({ email: 'proto@wedd.test' }, { actif: false });

    const presence = await request(app)
      .post(`/api/invites/${created.body.invite.inviteId}/presence`)
      .set('Authorization', `Bearer ${session.body.token}`);

    expect(presence.status).toBe(403);
    expect(presence.body.code).toBe('ACCOUNT_DISABLED');
    const invite = await Invite.findOne({ inviteId: created.body.invite.inviteId });
    expect(invite.status).toBe('A');
  });

  it('autorise le scan le jour du mariage et le lendemain, puis le refuse', async () => {
    await registerClient();
    const clientSession = await login('client@wedd.test');
    const created = await request(app)
      .post('/api/invite')
      .set('Authorization', `Bearer ${clientSession.body.token}`)
      .send({ titre: 'M', nom: 'Kamga', prenom: 'Paul', telephone: '699000000', status: 'A' });
    const inviteId = created.body.invite.inviteId;

    const parisToday = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const shiftDay = (ymd, days) => {
      const [year, month, day] = ymd.split('-').map(Number);
      return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
    };

    await User.updateOne({ email: 'client@wedd.test' }, { dateMariage: parisToday });
    const onWeddingDay = await request(app)
      .get(`/api/invites/${inviteId}`)
      .set('Authorization', `Bearer ${clientSession.body.token}`);
    expect(onWeddingDay.status).toBe(200);
    expect(onWeddingDay.body.isDatePassed).toBe(false);

    const scanOnWeddingDay = await request(app)
      .post(`/api/invites/${inviteId}/presence`)
      .set('Authorization', `Bearer ${clientSession.body.token}`);
    expect(scanOnWeddingDay.status).toBe(200);

    await User.updateOne({ email: 'client@wedd.test' }, { dateMariage: shiftDay(parisToday, -1) });
    const dayAfter = await request(app)
      .get(`/api/invites/${inviteId}`)
      .set('Authorization', `Bearer ${clientSession.body.token}`);
    expect(dayAfter.body.isDatePassed).toBe(false);

    await User.updateOne({ email: 'client@wedd.test' }, { dateMariage: shiftDay(parisToday, -2) });
    const closed = await request(app)
      .post(`/api/invites/${inviteId}/presence`)
      .set('Authorization', `Bearer ${clientSession.body.token}`);
    expect(closed.status).toBe(400);
    expect(closed.body.isDatePassed).toBe(true);
  });

  it('refuse le scan quand le client propriétaire est désactivé', async () => {
    await registerClient();
    const client = await User.findOne({ email: 'client@wedd.test' });
    await createUser({
      email: 'proto@wedd.test',
      role: 'protocole',
      createdBy: client._id,
    });
    const clientSession = await login('client@wedd.test');
    const created = await request(app)
      .post('/api/invite')
      .set('Authorization', `Bearer ${clientSession.body.token}`)
      .send({ titre: 'M', nom: 'Kamga', prenom: 'Paul', telephone: '699000000', status: 'A' });
    const session = await login('proto@wedd.test');
    await User.updateOne({ email: 'client@wedd.test' }, { actif: false });

    const presence = await request(app)
      .post(`/api/invites/${created.body.invite.inviteId}/presence`)
      .set('Authorization', `Bearer ${session.body.token}`);

    expect(presence.status).toBe(403);
    expect(presence.body.code).toBe('ACCOUNT_DISABLED');
    const invite = await Invite.findOne({ inviteId: created.body.invite.inviteId });
    expect(invite.status).toBe('A');
  });
});

describe('suppression du compte', () => {
  it('exige le mot de passe puis retire le mariage', async () => {
    await registerClient();
    const client = await User.findOne({ email: 'client@wedd.test' });
    await Invite.create({
      titre: 'M',
      nom: 'Kamga',
      prenom: 'Paul',
      userId: client._id,
      status: 'A',
    });
    await createUser({
      email: 'staff@wedd.test',
      role: 'manager',
      createdBy: client._id,
    });

    const session = await login('client@wedd.test');
    const wrong = await request(app)
      .post('/api/account/delete')
      .set('Authorization', `Bearer ${session.body.token}`)
      .send({ password: 'autre' });
    expect(wrong.status).toBe(400);

    const removed = await request(app)
      .post('/api/account/delete')
      .set('Authorization', `Bearer ${session.body.token}`)
      .send({ password });

    expect(removed.status).toBe(200);
    expect(await User.findOne({ email: 'client@wedd.test' })).toBeNull();
    expect(await User.findOne({ email: 'staff@wedd.test' })).toBeNull();
    expect(await Invite.countDocuments()).toBe(0);
  });
});
