import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_SUPPORT_ATTACHMENTS = 5;
export const MAX_SUPPORT_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const FILE_TYPES = {
  pdf: { mimeType: "application/pdf", extensions: [".pdf"] },
  jpeg: { mimeType: "image/jpeg", extensions: [".jpg", ".jpeg"] },
  png: { mimeType: "image/png", extensions: [".png"] },
};

export function getSupportUploadRoot() {
  return path.resolve(
    process.env.SUPPORT_UPLOAD_DIR ||
      path.join(process.cwd(), "storage", "support-tickets"),
  );
}

function detectFileType(buffer) {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "pdf";
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return "png";
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpeg";
  }

  return null;
}

export async function validateSupportAttachments(files) {
  if (files.length > MAX_SUPPORT_ATTACHMENTS) {
    throw new Error("Too many attachments");
  }

  const totalSize = files.reduce((sum, file) => sum + Number(file?.size || 0), 0);
  if (totalSize > MAX_SUPPORT_ATTACHMENT_BYTES) {
    throw new Error("Attachments exceed total size limit");
  }

  return Promise.all(
    files.map(async (file) => {
      if (
        !file ||
        typeof file.arrayBuffer !== "function" ||
        !file.name ||
        file.size <= 0
      ) {
        throw new Error("Invalid empty attachment");
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const type = detectFileType(buffer);
      const definition = type ? FILE_TYPES[type] : null;
      const extension = path.extname(file.name).toLowerCase();
      const filename = path.basename(file.name.replaceAll("\\", "/"));

      if (
        !definition ||
        !filename ||
        !definition.extensions.includes(extension) ||
        file.type !== definition.mimeType
      ) {
        throw new Error("Invalid attachment type");
      }

      return {
        buffer,
        filename,
        extension: type === "jpeg" ? extension : definition.extensions[0],
        mimeType: definition.mimeType,
        sizeBytes: buffer.length,
      };
    }),
  );
}

export async function storeSupportAttachments(ticketId, attachments) {
  if (!attachments.length) return [];

  const directory = path.join(getSupportUploadRoot(), String(ticketId));
  await mkdir(directory, { recursive: true });

  const stored = [];
  for (const attachment of attachments) {
    const storedFilename = `${randomUUID()}${attachment.extension}`;
    const storageKey = `${ticketId}/${storedFilename}`;
    const absolutePath = path.join(directory, storedFilename);
    await writeFile(absolutePath, attachment.buffer, { flag: "wx" });
    stored.push({
      filename: attachment.filename,
      storageKey,
      absolutePath,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
    });
  }

  return stored;
}

export async function removeSupportTicketFiles(ticketId) {
  await rm(path.join(getSupportUploadRoot(), String(ticketId)), {
    recursive: true,
    force: true,
  });
}

export async function readSupportAttachment(storageKey) {
  const root = getSupportUploadRoot();
  const absolutePath = path.resolve(root, storageKey);
  const relativePath = path.relative(root, absolutePath);

  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    throw new Error("Invalid attachment path");
  }

  return readFile(absolutePath);
}
