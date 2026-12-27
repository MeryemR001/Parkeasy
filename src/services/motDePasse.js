// Empreinte des mots de passe des comptes locaux (sans Firebase).
// On garde un sel au hasard et l'empreinte PBKDF2 : jamais le mot de passe.
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { getRandomBytes } from 'expo-crypto';

const TOURS = 3000; // plus il y en a, plus un essai au hasard est lent

export async function calculerEmpreinte(motDePasse, sel) {
  const octets = await pbkdf2Async(sha256, utf8ToBytes(motDePasse), hexToBytes(sel), { c: TOURS, dkLen: 32 });
  return bytesToHex(octets);
}

export async function proteger(motDePasse) {
  const sel = bytesToHex(getRandomBytes(16));
  return { sel, empreinte: await calculerEmpreinte(motDePasse, sel) };
}

export async function verifier(motDePasse, compte) {
  return (await calculerEmpreinte(motDePasse, compte.sel)) === compte.empreinte;
}
