// Also used by the functions, see functions/scripts/sync-shared-constants.mjs
export const LIMIT = {
    minWeight: 0,
    maxWeight: 100000,
    minNameLength: 1,
    maxNameLength: 100,
    maxTripDescriptionLength: 2000,
    importLimit: 200,
    // gear
    maxPrice: 1000000000000, // also in firestore.rules
    maxGearDescriptionLength: 200,
    maxGearArchiveNoteLength: 50,
    maxPurchasedFromLength: 100,
    maxProductUrlLength: 2048,
    // square
    gearPhotoWidth: 1280,
    gearPhotoHeight: 1280,
    // 16:9
    tripBannerImageWidth: 1600,
    tripBannerImageHeight: 900,
    // limits also in firestore.rules
    maxTripPhotos: 3,
    maxTagsPerPhoto: 20,
    tripPhotoMaxSide: 1600,
    tripPhotoThumbnailMinSide: 480,
    jpgQuality: 0.7,
    minQuantity: 1,
    maxQuantity: 100,
    maxFractionDigits: 1,
    avatarPhotoWidth: 512,
    avatarPhotoHeight: 512,
};
