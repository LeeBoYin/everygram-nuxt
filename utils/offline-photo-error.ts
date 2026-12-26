/** A photo can't be kept on the device to upload it later */
export class OfflinePhotoError extends Error {
    constructor() {
        super('Photos need a connection');
    }
}
