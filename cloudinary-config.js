export const CLOUDINARY_CLOUD_NAME = "dnojdifuy";
export const CLOUDINARY_UPLOAD_PRESET = "codetech_unsigned";

export async function uploadToCloudinary(file, folderName) {
  if (!CLOUDINARY_CLOUD_NAME) {
    throw new Error("Cloudinary cloud name is missing. ضع Cloud Name في cloudinary-config.js أو استخدم لينك بدل رفع ملف.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", folderName);

  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;

  const response = await fetch(url, {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText);
  }

  const data = await response.json();

  return {
    url: data.secure_url,
    path: data.public_id
  };
}