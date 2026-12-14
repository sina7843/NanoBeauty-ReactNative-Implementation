import type { ImageSourcePropType } from 'react-native';
import { getEnv } from '../config/env';

// Group A #15 (NANO-17): live content uses the clinic's media library (`media:<id>`, 103 imported photos with rights
// confirmed, these nine among them). The bundled copies only serve development data that hasn't run the import;
// unknown keys fall back to the labelled PhotoFrame placeholder. Team photos still need profile consent on file.
const IMAGES: Record<string, ImageSourcePropType> = {
  'clinic-interior': require('../../assets/imagery/clinic-interior.webp'),
  'clinic-treatment-room': require('../../assets/imagery/clinic-treatment-room.webp'),
  'team-anna': require('../../assets/imagery/team-anna.webp'),
  'team-maria': require('../../assets/imagery/team-maria.webp'),
  'team-naz': require('../../assets/imagery/team-naz.webp'),
  'treatment-facial': require('../../assets/imagery/treatment-facial.webp'),
  'treatment-hifu': require('../../assets/imagery/treatment-hifu.webp'),
  'treatment-laser': require('../../assets/imagery/treatment-laser.webp'),
  'treatment-prp': require('../../assets/imagery/treatment-prp.webp'),
};

/**
 * A bundled key, or a `media:<id>` library photo from the API (NANO-17: the clinic's imported photos). The API only
 * serves active photos to customers and sends `photo: null` for the rest, so a reference here is always showable.
 */
export function imageFor(key: string | null | undefined): ImageSourcePropType | undefined {
  if (!key) return undefined;
  if (key.startsWith('media:')) {
    let api: string | null = null;
    try {
      api = getEnv().apiUrl;
    } catch {
      api = null; // a bad build config shows the labelled placeholder, never a crash
    }
    return api ? { uri: `${api}/v1/media/${encodeURIComponent(key.slice(6))}` } : undefined;
  }
  return IMAGES[key];
}
