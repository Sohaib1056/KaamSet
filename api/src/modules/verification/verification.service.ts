import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';

type Doc = { label: string; required: boolean };

/**
 * The four checks; each one our team approves adds a badge to the profile. Each document is
 * uploaded on its own, under its name; `note` asks for typed text (customer references).
 */
export const LEVELS: { level: number; title: string; needsFiles: boolean; docs: Doc[]; note?: { label: string; required: boolean } }[] = [
  { level: 1, title: 'Mobile number and email', needsFiles: false, docs: [] },
  {
    level: 2,
    title: 'Identity',
    needsFiles: true,
    docs: [
      { label: 'CNIC front', required: true },
      { label: 'CNIC back', required: true },
      { label: 'Photo of your face', required: true },
    ],
  },
  {
    level: 3,
    title: 'Address or business',
    needsFiles: true,
    docs: [
      { label: 'Utility bill', required: true },
      { label: 'Shop photo or business card', required: false },
    ],
  },
  {
    level: 4,
    title: 'Skills and experience',
    needsFiles: false,
    docs: [{ label: 'Certificate or diploma', required: false }],
    note: { label: 'Two customer references', required: true },
  },
];

/** The text fields sent with the documents: one `labels` entry per file, in order, and the note. */
export type SubmitFields = { labels?: string | string[]; note?: string };

type LevelState = 'approved' | 'submitted' | 'rejected' | 'not_started';

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private readonly db: PrismaService,
    @InjectDisk('private') private readonly documents: StorageDisk,
  ) {}

  /** Each level's state, and whether the vendor's plan lets them send documents. */
  async overview(user: AuthUser) {
    const profile = await this.db.vendorProfile.findUnique({
      where: { userId: user.id },
      select: {
        plan: true,
        badges: { select: { level: true } },
        verifications: {
          orderBy: { createdAt: 'desc' },
          select: { level: true, status: true, adminNote: true, vendorNote: true, createdAt: true, files: { select: { id: true, label: true } } },
        },
      },
    });
    const locked = !profile || profile.plan === 'basic';
    return {
      locked,
      levels: LEVELS.map(({ level, title, needsFiles, docs, note }) => {
        const latest = profile?.verifications.find((v) => v.level === level);
        const state: LevelState = profile?.badges.some((b) => b.level === level)
          ? 'approved'
          : ((latest?.status as LevelState | undefined) ?? 'not_started');
        return {
          level,
          title,
          needsFiles,
          docs,
          noteField: note ?? null,
          state,
          // Why it was turned down, so the vendor can send the right documents again.
          note: state === 'rejected' ? latest?.adminNote ?? null : null,
          /** What the vendor sent last time, to open again (their own documents only). */
          files: latest?.files ?? [],
          myNote: latest?.vendorNote ?? null,
          sentAt: latest?.createdAt ?? null,
        };
      }),
    };
  }

  /** Sends one level's documents (already stored by the upload) to our team. */
  async submit(user: AuthUser, level: number, uploads: StoredUpload[], fields: SubmitFields = {}) {
    try {
      const profile = await this.db.vendorProfile.findUnique({
        where: { userId: user.id },
        select: { plan: true, badges: { where: { level }, select: { level: true } } },
      });
      if (!profile) throw new ConflictException('Fill in your profile first.');
      if (profile.plan === 'basic') throw new ForbiddenException('Upgrade to the Verified plan to send your documents.');
      if (profile.badges.length) throw new ConflictException('This level is already checked.');
      const spec = LEVELS.find((l) => l.level === level)!;
      const labels = [fields.labels ?? []].flat();
      if (labels.length !== uploads.length) throw new BadRequestException('Name each document you send.');
      if (labels.some((l) => !spec.docs.some((d) => d.label === l)) || new Set(labels).size !== labels.length) {
        throw new BadRequestException('Send each document once, in its own place.');
      }
      const missing = spec.docs.filter((d) => d.required && !labels.includes(d.label));
      if (missing.length) throw new BadRequestException(`Add: ${missing.map((d) => d.label).join(', ')}.`);
      const note = typeof fields.note === 'string' ? fields.note.trim().slice(0, 500) : '';
      if (spec.note?.required && note.length < 10) throw new BadRequestException(`Write the ${spec.note.label.toLowerCase()}: a name and phone number for each.`);

      const open = await this.db.verificationRequest.count({ where: { vendorId: user.id, level, status: 'submitted' } });
      if (open) throw new ConflictException('Our team is already checking this level.');

      await this.db.verificationRequest.create({
        data: {
          vendorId: user.id,
          level,
          vendorNote: spec.note ? note || null : null,
          files: { create: uploads.map((u, i) => ({ fileKey: u.key, label: labels[i]! })) },
        },
      });
    } catch (error) {
      // Nothing was saved, so the uploaded documents must not stay behind.
      await this.forget(uploads);
      throw error;
    }
    return this.overview(user);
  }

  /** One of the vendor's own documents, to open again. Nobody else's. */
  async ownFileKey(user: AuthUser, fileId: string) {
    const file = await this.db.verificationFile.findFirst({ where: { id: fileId, request: { vendorId: user.id } }, select: { fileKey: true } });
    if (!file) throw new NotFoundException('File not found.');
    return file.fileKey;
  }

  private async forget(uploads: StoredUpload[]) {
    if (!uploads.length) return;
    await this.documents.delete(uploads.map((u) => u.key)).catch((e: unknown) => this.logger.warn(`Could not delete documents: ${String(e)}`));
  }
}
