// Downloads the model files into `models/`, unless they are there already.
// They are deployed with the function, but too large for git.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// MobileSAM (https://github.com/ChaoningZhang/MobileSAM, Apache-2.0), converted
// to ONNX. Pinned: a changed file fails the checksum. New files need a new
// `MODEL` in src/shapes.ts, which computes the stored shapes again.
const BASE_URL =
    'https://huggingface.co/Acly/MobileSAM/resolve/0d3b403339b4674a82493d5e97964dd78089ddc8';
const FILES = {
    'mobile_sam_image_encoder.onnx':
        '580f5fb648ea1062c0aabc26217aed56921985f03f0cbbd852bba81d760cc749',
    'sam_mask_decoder_multi.onnx':
        '8976b90a87ba50a6a72217a5ff994f7d25ce16f2229fcc1ed259e1294c622ffe',
};
const DIR = new URL('../models/', import.meta.url);

const isValid = (content, sha256) =>
    createHash('sha256').update(content).digest('hex') === sha256;

mkdirSync(DIR, { recursive: true });
for (const [name, sha256] of Object.entries(FILES)) {
    const file = new URL(name, DIR);
    if (existsSync(file) && isValid(readFileSync(file), sha256)) continue;
    console.log(`Downloading ${name}`);
    const response = await fetch(`${BASE_URL}/${name}`);
    if (!response.ok) {
        throw new Error(`Failed to download ${name}: ${response.status}`);
    }
    const content = Buffer.from(await response.arrayBuffer());
    if (!isValid(content, sha256)) {
        throw new Error(`Wrong checksum of ${name}`);
    }
    writeFileSync(file, content);
}
