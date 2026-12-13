import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(ROOT_DIR, 'reports');
const SCREENSHOTS_BUGS_DIR = path.join(ROOT_DIR, 'screenshots', 'bugs');

/**
 * Extract entries from a ZIP buffer using Node's built-in zlib (no external deps).
 */
function readZipEntries(zipBuffer) {
  // Locate End of Central Directory (0x06054b50)
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= Math.max(0, zipBuffer.length - 65558); i -= 1) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP buffer: EOCD signature not found');
  }

  const entryCount = zipBuffer.readUInt16LE(eocdOffset + 10);
  let cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  for (let i = 0; i < entryCount; i += 1) {
    if (zipBuffer.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error('Invalid central directory header');
    }
    const compressionMethod = zipBuffer.readUInt16LE(cdOffset + 10);
    const compressedSize = zipBuffer.readUInt32LE(cdOffset + 20);
    const nameLen = zipBuffer.readUInt16LE(cdOffset + 28);
    const extraLen = zipBuffer.readUInt16LE(cdOffset + 30);
    const commentLen = zipBuffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cdOffset + 42);
    const name = zipBuffer.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString('utf8');

    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawData = zipBuffer.subarray(dataStart, dataStart + compressedSize);

    let content;
    if (compressionMethod === 0) {
      content = rawData;
    } else if (compressionMethod === 8) {
      content = zlib.inflateRawSync(rawData);
    } else {
      throw new Error(`Unsupported ZIP compression method ${compressionMethod} for ${name}`);
    }
    entries.set(name, content);
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

function parseReportIndexHtml(reportDirPath) {
  const indexPath = path.join(reportDirPath, 'index.html');
  if (!fs.existsSync(indexPath)) return null;

  const html = fs.readFileSync(indexPath, 'utf8');
  const match = html.match(/data:application\/zip;base64,([^<]+)/);
  if (!match) {
    throw new Error(`No playwrightReportBase64 payload found in ${indexPath}`);
  }

  const zipBuf = Buffer.from(match[1], 'base64');
  const entries = readZipEntries(zipBuf);
  const reportJsonBuf = entries.get('report.json');
  if (!reportJsonBuf) {
    throw new Error(`Missing report.json inside ${indexPath}`);
  }

  const report = JSON.parse(reportJsonBuf.toString('utf8'));
  const filePayloads = [];
  for (const [name, buf] of entries.entries()) {
    if (name !== 'report.json' && name.endsWith('.json')) {
      filePayloads.push(JSON.parse(buf.toString('utf8')));
    }
  }

  return { report, filePayloads };
}

function collectFailedCases(filePayloads, reportDirPath) {
  const failed = [];
  for (const fileEntry of filePayloads) {
    for (const tc of fileEntry.tests || []) {
      if (!tc.ok) {
        const lastResult = (tc.results || [])[tc.results.length - 1] || {};
        const firstError = (lastResult.errors || [])[0]?.message || '';
        const pngAttachments = (lastResult.attachments || []).filter(
          (a) => a.contentType === 'image/png' && a.path
        );
        const resolvedPngs = pngAttachments
          .map((a) => {
            const p = path.join(reportDirPath, a.path);
            return fs.existsSync(p) ? p : null;
          })
          .filter(Boolean);

        const idMatch = tc.title.match(/^(FR\d+-TC-?\d+)/i);
        failed.push({
          caseId: idMatch ? idMatch[1] : tc.title,
          projectName: tc.projectName,
          title: tc.title,
          errorPreview: firstError.split('\n')[0].slice(0, 140),
          screenshots: resolvedPngs,
        });
      }
    }
  }
  return failed;
}

function main() {
  const copyScreenshots = process.argv.includes('--copy-screenshots');
  if (!fs.existsSync(REPORTS_DIR)) {
    console.error('No reports/ directory found.');
    process.exit(1);
  }

  const dirs = fs
    .readdirSync(REPORTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  if (copyScreenshots) {
    fs.mkdirSync(SCREENSHOTS_BUGS_DIR, { recursive: true });
  }

  const summary = [];
  let copiedCount = 0;

  for (const dirName of dirs) {
    const dirPath = path.join(REPORTS_DIR, dirName);
    const parsed = parseReportIndexHtml(dirPath);
    if (!parsed) continue;

    const { report, filePayloads } = parsed;
    const stats = report.stats || {};
    const title = report.options?.title || '';
    const metadata = report.metadata || {};
    const hasRunBy = title.includes('Run by: 23120312') && metadata['Run by'] === '23120312';
    const hasIso = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(title);
    const failedCases = collectFailedCases(filePayloads, dirPath);

    const perProject = {};
    for (const f of report.files || []) {
      for (const t of f.tests || []) {
        const proj = t.projectName || 'unknown';
        if (!perProject[proj]) perProject[proj] = { total: 0, passed: 0, failed: 0, skipped: 0 };
        perProject[proj].total += 1;
        if (t.outcome === 'expected' || t.outcome === 'flaky') perProject[proj].passed += 1;
        else if (t.outcome === 'skipped') perProject[proj].skipped += 1;
        else perProject[proj].failed += 1;
      }
    }

    if (copyScreenshots && !dirName.startsWith('consolidated-')) {
      for (const fail of failedCases) {
        if (fail.screenshots.length > 0) {
          const safeCase = fail.caseId.replace(/[^a-zA-Z0-9_-]/g, '_');
          const safeProj = String(fail.projectName || 'browser').replace(/[^a-zA-Z0-9_-]/g, '_');
          const destName = `${safeCase}_${safeProj}.png`;
          fs.copyFileSync(fail.screenshots[0], path.join(SCREENSHOTS_BUGS_DIR, destName));
          copiedCount += 1;
        }
      }
    }

    summary.push({
      dir: `reports/${dirName}`,
      title,
      hasRunBy,
      hasIso,
      total: stats.total || 0,
      passed: stats.expected || 0,
      failed: stats.unexpected || 0,
      skipped: stats.skipped || 0,
      perProject,
      failedIds: failedCases.map((f) => `${f.caseId}(${f.projectName})`),
      screenshotCount: failedCases.filter((f) => f.screenshots.length > 0).length,
    });
  }

  console.log(JSON.stringify({ reportsCount: summary.length, copiedScreenshots: copiedCount, summary }, null, 2));
}

main();
