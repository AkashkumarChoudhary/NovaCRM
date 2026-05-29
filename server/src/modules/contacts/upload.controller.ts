import { RequestHandler } from 'express';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import { assertCanAccessOwned } from '../../lib/scope';

export const uploadAvatar: RequestHandler = async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No file uploaded');
  const contact = await prisma.contact.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!contact) throw ApiError.notFound('Contact not found');
  await assertCanAccessOwned(req.user!, contact.ownerId);
  const avatarUrl = `/uploads/${req.file.filename}`;
  const updated = await prisma.contact.update({ where: { id: contact.id }, data: { customFields: { ...(contact.customFields as object), avatarUrl } } });
  res.json({ avatarUrl, contact: updated });
};
