const Notification = require('../models/Notification');
exports.notify = (user, payload) => Notification.create({ user, ...payload });
exports.notifyMany = (users, payload) =>
  users.length ? Notification.insertMany(users.map((user) => ({ user, ...payload }))) : Promise.resolve([]);
