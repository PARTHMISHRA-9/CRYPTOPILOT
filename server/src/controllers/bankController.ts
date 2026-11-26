import { Response } from 'express';
import { AuthRequest } from '../types';
import { BankAccount } from '../models/BankAccount';
import { findBankByCode, searchBanks } from '../data/indianBanks';

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_RE = /^\d{9,18}$/;

export const listBanks = async (req: AuthRequest, res: Response): Promise<void> => {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const region = typeof req.query.region === 'string' ? req.query.region : undefined;
  res.json(searchBanks(q, region));
};

export const listSavedAccounts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const accounts = await BankAccount.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(
      accounts.map((a) => ({
        id: a._id,
        bankCode: a.bankCode,
        bankName: a.bankName,
        accountHolderName: a.accountHolderName,
        accountLast4: a.accountLast4,
        ifsc: a.ifsc,
        createdAt: a.createdAt,
      }))
    );
  } catch (error: any) {
    console.error('Error listing bank accounts:', error);
    res.status(500).json({ message: 'Failed to load saved bank accounts' });
  }
};

export const saveBankAccount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bankCode, accountHolderName, accountNumber, ifsc } = req.body;
    const bank = findBankByCode(String(bankCode || ''));
    if (!bank) {
      res.status(400).json({ message: 'Select a valid bank from the list' });
      return;
    }

    const holder = String(accountHolderName || '').trim();
    if (holder.length < 2) {
      res.status(400).json({ message: 'Account holder name is required' });
      return;
    }

    const acc = String(accountNumber || '').replace(/\s/g, '');
    if (!ACCOUNT_RE.test(acc)) {
      res.status(400).json({ message: 'Account number must be 9–18 digits' });
      return;
    }

    let ifscCode = String(ifsc || '').toUpperCase().replace(/\s/g, '');
    if (bank.region === 'india') {
      if (!IFSC_RE.test(ifscCode)) {
        res.status(400).json({ message: 'IFSC must look like HDFC0001234 (11 characters)' });
        return;
      }
      if (bank.ifscPrefix && !ifscCode.startsWith(bank.ifscPrefix)) {
        res.status(400).json({
          message: `IFSC prefix should be ${bank.ifscPrefix} for ${bank.name}`,
        });
        return;
      }
    } else {
      ifscCode = ifscCode || 'INTL0000000';
    }

    const last4 = acc.slice(-4);
    const existing = await BankAccount.findOne({
      userId: req.userId,
      ifsc: ifscCode,
      accountLast4: last4,
    });
    if (existing) {
      res.json({
        id: existing._id,
        bankCode: existing.bankCode,
        bankName: existing.bankName,
        accountHolderName: existing.accountHolderName,
        accountLast4: existing.accountLast4,
        ifsc: existing.ifsc,
      });
      return;
    }

    const saved = await BankAccount.create({
      userId: req.userId,
      bankCode: bank.code,
      bankName: bank.name,
      accountHolderName: holder,
      accountLast4: last4,
      ifsc: ifscCode,
    });

    res.status(201).json({
      id: saved._id,
      bankCode: saved.bankCode,
      bankName: saved.bankName,
      accountHolderName: saved.accountHolderName,
      accountLast4: saved.accountLast4,
      ifsc: saved.ifsc,
    });
  } catch (error: any) {
    if (error?.code === 11000) {
      res.status(400).json({ message: 'This beneficiary is already saved' });
      return;
    }
    console.error('Error saving bank account:', error);
    res.status(500).json({ message: 'Failed to save bank account' });
  }
};

export const deleteBankAccount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deleted = await BankAccount.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!deleted) {
      res.status(404).json({ message: 'Bank account not found' });
      return;
    }
    res.json({ message: 'Beneficiary removed' });
  } catch (error: any) {
    console.error('Error deleting bank account:', error);
    res.status(500).json({ message: 'Failed to remove bank account' });
  }
};
