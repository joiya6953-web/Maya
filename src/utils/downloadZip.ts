async function downloadArchiveFromEndpoint(endpoint: string, filename: string): Promise<boolean> {
  try {
    const resp = await fetch(endpoint);
    if (!resp.ok) return false;
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}

export async function triggerCompleteAppZipDownload(): Promise<boolean> {
  return downloadArchiveFromEndpoint(
    "/api/download-app-bundle",
    "JARVIS-MAYA-Complete-App.zip"
  );
}

export async function triggerMayaAndroidZipDownload(): Promise<boolean> {
  return downloadArchiveFromEndpoint(
    "/api/download-android-project",
    "MAYA-AI-Android-Project.zip"
  );
}
