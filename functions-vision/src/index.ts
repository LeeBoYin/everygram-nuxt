import { initializeApp } from 'firebase-admin/app';
import { setGlobalOptions } from 'firebase-functions/v2';

// Apart from `functions/`, as the packages and the model are large: they would
// make every other function slower to start and to deploy.
setGlobalOptions({ region: 'asia-northeast1' });

// uses the service account of the function, no key needed
initializeApp({ storageBucket: 'everygram.appspot.com' });

export { onTripPhotoTagged } from './on-trip-photo-tagged';
