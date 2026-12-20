const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_RAW_SIZE = 5 * 1024 * 1024;
const AVATAR_SIZE = 96;

export async function processAvatarFile(file) {
    if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error("Only PNG, JPEG, or WebP are supported");
    }
    if (file.size > MAX_RAW_SIZE) {
        throw new Error("The file is too large (maximum 5 MB)");
    }

    const bitmap = await createImageBitmap(file);

    try {
        const canvas = document.createElement("canvas");
        canvas.width = AVATAR_SIZE;
        canvas.height = AVATAR_SIZE;

        const ctx = canvas.getContext("2d");

        const minSide = Math.min(bitmap.width, bitmap.height);
        const sx = (bitmap.width - minSide) / 2;
        const sy = (bitmap.height - minSide) / 2;

        ctx.drawImage(
            bitmap,
            sx, sy, minSide, minSide,
            0, 0, AVATAR_SIZE, AVATAR_SIZE
        );

        return canvas.toDataURL("image/webp", 0.8);
    } finally {
        bitmap.close();
    }
}