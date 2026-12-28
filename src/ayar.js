import { MARKA } from '../marka.config.js';

export const AYAR = {
  telefon: MARKA.telefon,
  telefonYazi: MARKA.telefonYazi,
  telegram: MARKA.telegram,
  instagram: MARKA.instagram,
  adres: `${MARKA.adres.sokak}, ${MARKA.adres.ilce} / ${MARKA.adres.il}`,
  harita: MARKA.harita,
  siparisWebhook: MARKA.siparisWebhook || '',
};
