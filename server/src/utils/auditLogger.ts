import { AuditLog } from '../models/AuditLog';
import { Types } from 'mongoose';

export const writeAuditLog = async (
  userId: string | Types.ObjectId,
  userEmail: string,
  action: string,
  details: string,
  ipAddress = '127.0.0.1'
): Promise<void> => {
  try {
    const userObjectId = typeof userId === 'string' ? new Types.ObjectId(userId) : userId;
    
    await AuditLog.create({
      userId: userObjectId,
      userEmail,
      action,
      details,
      ipAddress,
    });
  } catch (error) {
    console.error('Failed to write compliance audit log:', error);
  }
};
