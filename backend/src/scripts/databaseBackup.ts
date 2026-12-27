import { randomBytes, scrypt as scryptCallback, createCipheriv, createDecipheriv } from 'crypto';
import { createReadStream, createWriteStream } from 'fs';
import { access, appendFile, link, mkdir, open, rm, stat } from 'fs/promises';
import path from 'path';
import { createGunzip, createGzip } from 'zlib';
import { pipeline } from 'stream/promises';
import { PassThrough, Readable } from 'stream';
import { createInterface } from 'readline';
import { BSON, Db, Document, MongoClient } from 'mongodb';
import { redactConnectionError } from '../config/db';

const archiveMagic = 'retail-cash-db-backup';
const archiveVersion = 1;
const authTagLength = 16;
const keyLength = 32;
const saltLength = 16;
const ivLength = 12;

interface ArchiveHeader {
  magic: string;
  version: number;
  salt: string;
  iv: string;
}

interface CollectionManifest {
  name: string;
  options: Document;
  indexes: Document[];
}

interface BackupManifest {
  kind: 'manifest';
  formatVersion: number;
  sourceDatabase: string;
  createdAt: string;
  collections: CollectionManifest[];
}

interface BackupSummary {
  databaseName: string;
  collections: number;
  documents: number;
}

function databaseNameFromUri(uri: string): string {
  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error('Provide a valid MongoDB URI.');
  }

  if (
    parsed.protocol !== 'mongodb:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)
  ) {
    throw new Error('Backup and restore commands are restricted to loopback MongoDB servers.');
  }

  const name = decodeURIComponent(parsed.pathname.replace(/^\/+/, '').split('/')[0] || '');
  if (!name) {
    throw new Error('The MongoDB URI must include a database name.');
  }
  return name;
}

function getPassphrase(): string {
  const passphrase = process.env.RCS_BACKUP_PASSPHRASE || '';
  validatePassphrase(passphrase);
  return passphrase;
}

function validatePassphrase(passphrase: string): void {
  if (Buffer.byteLength(passphrase, 'utf8') < 20) {
    throw new Error('Set RCS_BACKUP_PASSPHRASE to a unique secret of at least 20 bytes.');
  }
}

async function deriveKey(passphrase: string, salt: Buffer): Promise<Buffer> {
  validatePassphrase(passphrase);
  return new Promise((resolve, reject) => {
    scryptCallback(
      passphrase,
      salt,
      keyLength,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey);
      }
    );
  });
}

function archiveHeaderFromBuffer(buffer: Buffer): { header: ArchiveHeader; length: number } {
  const newline = buffer.indexOf(0x0a);
  if (newline < 0 || newline > 1024) {
    throw new Error('Backup archive header is missing or invalid.');
  }

  let header: ArchiveHeader;
  try {
    header = JSON.parse(buffer.subarray(0, newline).toString('utf8')) as ArchiveHeader;
  } catch {
    throw new Error('Backup archive header is not valid JSON.');
  }
  if (
    header.magic !== archiveMagic ||
    header.version !== archiveVersion ||
    Buffer.from(header.salt, 'base64').length !== saltLength ||
    Buffer.from(header.iv, 'base64').length !== ivLength
  ) {
    throw new Error('Backup archive format is not supported.');
  }
  return { header, length: newline + 1 };
}

async function readArchiveMetadata(archivePath: string): Promise<{
  header: ArchiveHeader;
  headerLength: number;
  fileSize: number;
  authTag: Buffer;
}> {
  const info = await stat(archivePath);
  if (!info.isFile() || info.size <= authTagLength) {
    throw new Error('Backup archive must be a non-empty regular file.');
  }

  const handle = await open(archivePath, 'r');
  try {
    const headerBuffer = Buffer.alloc(1025);
    const { bytesRead } = await handle.read(headerBuffer, 0, headerBuffer.length, 0);
    const { header, length } = archiveHeaderFromBuffer(headerBuffer.subarray(0, bytesRead));
    if (info.size <= length + authTagLength) {
      throw new Error('Backup archive has no encrypted payload.');
    }
    const authTag = Buffer.alloc(authTagLength);
    const tagRead = await handle.read(authTag, 0, authTagLength, info.size - authTagLength);
    if (tagRead.bytesRead !== authTagLength) {
      throw new Error('Backup archive authentication tag is truncated.');
    }
    return { header, headerLength: length, fileSize: info.size, authTag };
  } finally {
    await handle.close();
  }
}

async function* backupEntries(database: Db): AsyncGenerator<string> {
  const listed = await database.listCollections({}, { nameOnly: false }).toArray();
  const collectionInfos = listed.filter(
    (collection) => collection.type === 'collection' && !collection.name.startsWith('system.')
  );
  const collections: CollectionManifest[] = [];

  for (const info of collectionInfos) {
    const collection = database.collection(info.name);
    const indexes = (await collection.indexes()).filter((index) => index.name !== '_id_').map((index) => {
      const { ns: _namespace, v: _version, background: _background, ...definition } = index;
      return definition;
    });
    collections.push({
      name: info.name,
      options: info.options || {},
      indexes,
    });
  }

  const manifest: BackupManifest = {
    kind: 'manifest',
    formatVersion: archiveVersion,
    sourceDatabase: database.databaseName,
    createdAt: new Date().toISOString(),
    collections,
  };
  yield `${JSON.stringify(manifest)}\n`;

  const counts: Record<string, number> = Object.fromEntries(collections.map(({ name }) => [name, 0]));
  for (const { name } of collections) {
    const cursor = database.collection(name).find({});
    try {
      for await (const document of cursor) {
        counts[name] += 1;
        yield `${BSON.EJSON.stringify({ kind: 'document', collection: name, document }, { relaxed: false })}\n`;
      }
    } finally {
      await cursor.close();
    }
  }
  yield `${JSON.stringify({ kind: 'end', counts })}\n`;
}

function makeCiphertextReadStream(
  archivePath: string,
  headerLength: number,
  fileSize: number,
  header: ArchiveHeader,
  authTag: Buffer,
  key: Buffer
) {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(header.iv, 'base64')
  );
  decipher.setAuthTag(authTag);
  const output = new PassThrough();
  void pipeline(
    createReadStream(archivePath, {
    start: headerLength,
    end: fileSize - authTagLength - 1,
    }),
    decipher,
    createGunzip(),
    output
  ).catch((error: unknown) => output.destroy(error instanceof Error ? error : new Error('Archive stream failed.')));
  return output;
}

async function inspectArchive(
  archivePath: string,
  passphrase: string
): Promise<{ metadata: Awaited<ReturnType<typeof readArchiveMetadata>>; manifest: BackupManifest; summary: BackupSummary }> {
  const metadata = await readArchiveMetadata(archivePath);
  const key = await deriveKey(passphrase, Buffer.from(metadata.header.salt, 'base64'));
  const lineReader = createInterface({
    input: makeCiphertextReadStream(
      archivePath,
      metadata.headerLength,
      metadata.fileSize,
      metadata.header,
      metadata.authTag,
      key
    ),
    crlfDelay: Infinity,
  });

  let manifest: BackupManifest | undefined;
  const observed: Record<string, number> = {};
  let ended = false;
  let documents = 0;
  try {
    for await (const line of lineReader) {
      if (!line) throw new Error('Backup archive contains an empty record.');
      let record: Document;
      try {
        record = BSON.EJSON.parse(line, { relaxed: false }) as Document;
      } catch {
        throw new Error('Backup archive contains an invalid Extended JSON record.');
      }

      if (!manifest) {
        if (
          record.kind !== 'manifest' ||
          Number(record.formatVersion) !== archiveVersion ||
          typeof record.sourceDatabase !== 'string' ||
          !Array.isArray(record.collections)
        ) {
          throw new Error('Backup archive manifest is invalid.');
        }
        const names = new Set<string>();
        for (const collection of record.collections as CollectionManifest[]) {
          if (
            typeof collection.name !== 'string' ||
            !collection.name ||
            collection.name.startsWith('system.') ||
            collection.name.includes('$') ||
            names.has(collection.name) ||
            !Array.isArray(collection.indexes)
          ) {
            throw new Error('Backup archive contains an invalid collection manifest.');
          }
          names.add(collection.name);
          observed[collection.name] = 0;
        }
        manifest = record as unknown as BackupManifest;
        continue;
      }

      if (record.kind === 'end') {
        const declaredCounts = record.counts as Record<string, number>;
        if (
          ended ||
          !declaredCounts ||
          Object.keys(declaredCounts).length !== Object.keys(observed).length ||
          Object.entries(observed).some(([name, count]) => Number(declaredCounts[name]) !== count)
        ) {
          throw new Error('Backup archive document counts do not match its manifest.');
        }
        ended = true;
        continue;
      }
      if (
        ended ||
        record.kind !== 'document' ||
        typeof record.collection !== 'string' ||
        !Object.prototype.hasOwnProperty.call(observed, record.collection) ||
        !record.document ||
        typeof record.document !== 'object' ||
        !Object.prototype.hasOwnProperty.call(record.document, '_id')
      ) {
        throw new Error('Backup archive contains an invalid document record.');
      }
      observed[record.collection] += 1;
      documents += 1;
    }
  } finally {
    lineReader.close();
  }
  if (!manifest || !ended) {
    throw new Error('Backup archive is incomplete.');
  }
  return {
    metadata,
    manifest,
    summary: {
      databaseName: manifest.sourceDatabase,
      collections: manifest.collections.length,
      documents,
    },
  };
}

async function* archiveDocuments(
  archivePath: string,
  inspected: Awaited<ReturnType<typeof inspectArchive>>,
  key: Buffer
): AsyncGenerator<Document> {
  const lineReader = createInterface({
    input: makeCiphertextReadStream(
      archivePath,
      inspected.metadata.headerLength,
      inspected.metadata.fileSize,
      inspected.metadata.header,
      inspected.metadata.authTag,
      key
    ),
    crlfDelay: Infinity,
  });
  let manifestRead = false;
  try {
    for await (const line of lineReader) {
      const record = BSON.EJSON.parse(line, { relaxed: false }) as Document;
      if (!manifestRead) {
        manifestRead = true;
        continue;
      }
      if (record.kind === 'end') continue;
      yield record as Document;
    }
  } finally {
    lineReader.close();
  }
}

export async function createEncryptedBackup(
  mongoUri: string,
  archivePath: string,
  passphrase = getPassphrase()
): Promise<BackupSummary> {
  const databaseName = databaseNameFromUri(mongoUri);
  if (!/(?:^|[_-])test$/i.test(databaseName)) {
    throw new Error('Backup tool only accepts local databases whose name ends in test.');
  }
  const absoluteArchivePath = path.resolve(archivePath);
  const relativePath = path.relative(process.cwd(), absoluteArchivePath);
  if (!relativePath.startsWith('..') && !path.isAbsolute(relativePath)) {
    throw new Error('Store backups outside the repository so they cannot be committed accidentally.');
  }
  if (!absoluteArchivePath.toLowerCase().endsWith('.rcsbak')) {
    throw new Error('Encrypted backup files must use the .rcsbak extension.');
  }
  await mkdir(path.dirname(absoluteArchivePath), { recursive: true });
  const temporaryPath = `${absoluteArchivePath}.${randomBytes(8).toString('hex')}.partial`;
  const salt = randomBytes(saltLength);
  const iv = randomBytes(ivLength);
  const key = await deriveKey(passphrase, salt);
  const header: ArchiveHeader = {
    magic: archiveMagic,
    version: archiveVersion,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
  };
  const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const database = client.db(databaseName);
    const summaryCounts: Record<string, number> = {};
    for (const info of await database.listCollections({}, { nameOnly: false }).toArray()) {
      if (info.type === 'collection' && !info.name.startsWith('system.')) {
        summaryCounts[info.name] = await database.collection(info.name).countDocuments({});
      }
    }
    const summary: BackupSummary = {
      databaseName,
      collections: Object.keys(summaryCounts).length,
      documents: Object.values(summaryCounts).reduce((total, count) => total + count, 0),
    };

    await open(temporaryPath, 'wx').then(async (handle) => {
      try {
        await handle.writeFile(`${JSON.stringify(header)}\n`, 'utf8');
      } finally {
        await handle.close();
      }
    });
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    await pipeline(
      Readable.from(backupEntries(database)),
      createGzip({ level: 9 }),
      cipher,
      createWriteStream(temporaryPath, { flags: 'a' })
    );
    await appendFile(temporaryPath, cipher.getAuthTag());
    await link(temporaryPath, absoluteArchivePath);
    await rm(temporaryPath);
    return summary;
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  } finally {
    await client.close();
  }
}

export async function restoreEncryptedBackup(
  mongoUri: string,
  archivePath: string,
  passphrase = getPassphrase()
): Promise<BackupSummary> {
  const databaseName = databaseNameFromUri(mongoUri);
  if (!/(?:^|[_-])restore_test$/i.test(databaseName)) {
    throw new Error('Restore tool only accepts a fresh local database whose name ends in restore_test.');
  }
  const absoluteArchivePath = path.resolve(archivePath);
  const inspected = await inspectArchive(absoluteArchivePath, passphrase);
  const salt = Buffer.from(inspected.metadata.header.salt, 'base64');
  const key = await deriveKey(passphrase, salt);
  const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const database = client.db(databaseName);
    const existing = await database.listCollections({}, { nameOnly: true }).toArray();
    if (existing.length > 0) {
      throw new Error('Restore target is not empty. No data was changed.');
    }

    for (const collection of inspected.manifest.collections) {
      await database.createCollection(collection.name, collection.options);
    }
    const batch = new Map<string, Document[]>();
    for (const collection of inspected.manifest.collections) batch.set(collection.name, []);
    for await (const record of archiveDocuments(absoluteArchivePath, inspected, key)) {
      const documents = batch.get(record.collection as string);
      if (!documents) throw new Error('Backup document references an unknown collection.');
      documents.push(record.document as Document);
      if (documents.length >= 250) {
        await database.collection(record.collection as string).insertMany(documents, { ordered: true });
        documents.length = 0;
      }
    }
    for (const [collectionName, documents] of batch) {
      if (documents.length) {
        await database.collection(collectionName).insertMany(documents, { ordered: true });
      }
    }
    for (const collection of inspected.manifest.collections) {
      if (collection.indexes.length) {
        await database.collection(collection.name).createIndexes(collection.indexes as never[]);
      }
    }
    return { ...inspected.summary, databaseName };
  } finally {
    await client.close();
  }
}

function parseArguments(args: string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (let index = 0; index < args.length; index += 2) {
    const key = args[index];
    const value = args[index + 1];
    if (!key.startsWith('--') || !value || value.startsWith('--') || values[key]) {
      throw new Error(`Invalid command arguments near ${key || '(end)'}.`);
    }
    values[key] = value;
  }
  return values;
}

async function runCli(): Promise<void> {
  const [action, ...args] = process.argv.slice(2);
  const options = parseArguments(args);
  const uri = options['--uri'];
  const archive = options['--archive'] || options['--out'];
  if (!uri || !archive) {
    throw new Error(
      'Usage: db:backup --uri <local-test-uri> --out <path.rcsbak> | db:restore --uri <local-restore_test-uri> --archive <path.rcsbak>'
    );
  }

  if (action === 'backup') {
    const result = await createEncryptedBackup(uri, archive);
    console.info(`[Backup] Encrypted archive created outside the repository: ${path.resolve(archive)}`);
    console.info(`[Backup] ${result.collections} collections, ${result.documents} documents.`);
    return;
  }
  if (action === 'restore') {
    const result = await restoreEncryptedBackup(uri, archive);
    console.info(`[Restore] ${result.collections} collections, ${result.documents} documents restored.`);
    return;
  }
  throw new Error('Choose the backup or restore action.');
}

if (require.main === module) {
  runCli().catch((error: unknown) => {
    console.error('[Database backup]', JSON.stringify(redactConnectionError(error)));
    process.exitCode = 1;
  });
}
