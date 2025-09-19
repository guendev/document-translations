import JSZip from 'jszip';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import * as xpath from 'xpath';

type TextsMap = Record<number, { originalText: string; translatedText: string }>;
type Options = {
    normalize?: 'NFC' | 'NFD' | 'NFKC' | 'NFKD' | false;
    caseSensitive?: boolean;
    includeAllParts?: boolean;
};

export async function translateDocxWithMap(
    docxBuffer: ArrayBuffer | Buffer,
    texts: TextsMap,
    opts: Options = { normalize: 'NFC', caseSensitive: true, includeAllParts: true }
): Promise<Uint8Array> {
    const zip = await JSZip.loadAsync(docxBuffer as any);

    const defaultParts = ['word/document.xml'];
    const extraParts = [
        'word/header1.xml','word/header2.xml','word/header3.xml',
        'word/footer1.xml','word/footer2.xml','word/footer3.xml',
        'word/footnotes.xml','word/endnotes.xml','word/comments.xml',
    ];
    const parts = (opts.includeAllParts ? [...defaultParts, ...extraParts] : defaultParts)
        .filter(p => zip.file(p));

    const pairs = Object.values(texts)
        .filter(x => x.originalText && x.translatedText !== undefined)
        .map(x => ({ from: x.originalText, to: x.translatedText }))
        .sort((a,b) => b.from.length - a.from.length);

    const norm = (s: string) => (opts.normalize ? s.normalize(opts.normalize) : s);

    for (const path of parts) {
        const xml = await zip.file(path)!.async('string');
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        const ns = xpath.useNamespaces({ w: 'http://schemas.openxmlformats.org/wordprocessingml/2006/main' });

        // xử lý THEO ĐOẠN
        const paragraphs = ns('//w:p', doc) as Node[];
        for (const p of paragraphs) {
            const tNodes = ns('.//w:t', p) as Node[];
            if (!tNodes.length) continue;

            // gom text của đoạn
            let combined = '';
            const segLens: number[] = [];
            for (const n of tNodes) {
                const t = n.textContent ?? '';
                combined += t;
                segLens.push(graphemeCount(t));
            }

            const before = norm(combined);
            let work = before;
            for (const { from, to } of pairs) {
                const re = buildSafeRegex(norm(from), !!opts.caseSensitive);
                work = work.replace(re, to);
            }
            if (work === before) continue;

            // phân bổ theo SỐ GRAPHEME mỗi <w:t> ban đầu
            const g = splitGraphemes(work);
            let cursor = 0;
            for (let i = 0; i < tNodes.length; i++) {
                const want = (i === tNodes.length - 1) ? g.length - cursor : segLens[i];
                const slice = g.slice(cursor, Math.min(cursor + want, g.length)).join('');
                (tNodes[i] as any).textContent = slice;
                cursor += want;
                if (cursor > g.length) cursor = g.length;
            }
        }

        const updated = new XMLSerializer().serializeToString(doc);
        zip.file(path, updated);
    }

    return await zip.generateAsync({ type: 'uint8array' });
}

// ===== Helpers =====
function buildSafeRegex(src: string, caseSensitive: boolean) {
    const escaped = src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(escaped, 'g' + (caseSensitive ? '' : 'i'));
}

let seg: Intl.Segmenter | null = null;
try { seg = new (Intl as any).Segmenter('vi', { granularity: 'grapheme' }); } catch {}

function splitGraphemes(s: string): string[] {
    if (seg) { return Array.from(seg.segment(s), (it: any) => it.segment); }
    // fallback: code points
    return Array.from(s);
}
function graphemeCount(s: string) { return splitGraphemes(s).length; }