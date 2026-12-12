export async function createHiddenVideo(
  sourceVideoTrack: MediaStreamTrack
): Promise<HTMLVideoElement> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.style.cssText =
    "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1;";
  document.body.appendChild(video);

  video.srcObject = new MediaStream([sourceVideoTrack]);
  await video.play();

  if (video.readyState < 2 || video.videoWidth === 0) {
    await new Promise<void>((resolve) => {
      const done = () => {
        video.removeEventListener("loadeddata", done);
        video.removeEventListener("canplay", done);
        resolve();
      };
      video.addEventListener("loadeddata", done);
      video.addEventListener("canplay", done);
    });
  }

  return video;
}

export function drawBlurredFrame(
  video: HTMLVideoElement,
  outCtx: CanvasRenderingContext2D,
  blurCanvas: HTMLCanvasElement,
  blurCtx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  blurCtx.imageSmoothingEnabled = true;
  blurCtx.imageSmoothingQuality = "high";
  blurCtx.drawImage(video, 0, 0, blurCanvas.width, blurCanvas.height);

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = "high";
  outCtx.drawImage(blurCanvas, 0, 0, width, height);

  // Pass kedua dengan sedikit offset agar blur halus di semua browser (termasuk Safari)
  outCtx.save();
  outCtx.globalAlpha = 0.5;
  outCtx.drawImage(blurCanvas, -4, 0, width + 8, height);
  outCtx.drawImage(blurCanvas, 0, -4, width, height + 8);
  outCtx.restore();
}
