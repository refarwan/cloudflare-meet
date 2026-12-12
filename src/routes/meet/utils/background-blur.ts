import { createHiddenVideo, drawBlurredFrame } from "./blur-canvas.ts";

import type { ImageSegmenter } from "@mediapipe/tasks-vision";

const WASM_ROOT = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/latest/selfie_segmenter_landscape.tflite";

let segmenterPromise: Promise<ImageSegmenter> | null = null;

function isSafariBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
}

async function getSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const { FilesetResolver, ImageSegmenter: Segmenter } =
        await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);
      const create = (delegate: "GPU" | "CPU") =>
        Segmenter.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO",
          outputCategoryMask: false,
          outputConfidenceMasks: true
        });

      if (isSafariBrowser()) return await create("CPU");
      try {
        return await create("GPU");
      } catch {
        return await create("CPU");
      }
    })().catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

export interface BackgroundBlurProcessor {
  stream: MediaStream;
  videoTrack: MediaStreamTrack;
  stop: () => void;
}

export async function createBackgroundBlurProcessor(
  sourceVideoTrack: MediaStreamTrack
): Promise<BackgroundBlurProcessor> {
  const segmenter = await getSegmenter();
  const video = await createHiddenVideo(sourceVideoTrack);

  const width = video.videoWidth || 640;
  const height = video.videoHeight || 480;

  const outCanvas = document.createElement("canvas");
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext("2d");

  const blurCanvas = document.createElement("canvas");
  blurCanvas.width = Math.max(24, Math.round(width / 16));
  blurCanvas.height = Math.max(18, Math.round(height / 16));
  const blurCtx = blurCanvas.getContext("2d");

  const maskCanvas = document.createElement("canvas");
  const maskCtx = maskCanvas.getContext("2d");

  const fgCanvas = document.createElement("canvas");
  fgCanvas.width = width;
  fgCanvas.height = height;
  const fgCtx = fgCanvas.getContext("2d");

  if (!outCtx || !blurCtx || !maskCtx || !fgCtx) {
    video.remove();
    throw new Error("Canvas 2D tidak tersedia.");
  }

  let maskImg: ImageData | null = null;
  let running = true;
  let rafId = 0;
  let lastVideoTime = -1;
  let lastTimestamp = 0;

  const renderFrame = () => {
    if (!running) return;
    if (video.readyState >= 2 && video.videoWidth > 0 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const now = Math.max(lastTimestamp + 1, Math.round(performance.now()));
      lastTimestamp = now;

      const result = segmenter.segmentForVideo(video, now);
      const masks = result.confidenceMasks;
      const personMask = masks && masks.length > 1 ? masks[1] : masks?.[0];

      drawBlurredFrame(video, outCtx, blurCanvas, blurCtx, width, height);

      if (personMask) {
        const mw = personMask.width;
        const mh = personMask.height;
        const scores = personMask.getAsFloat32Array();
        if (!maskImg || maskCanvas.width !== mw || maskCanvas.height !== mh) {
          maskCanvas.width = mw;
          maskCanvas.height = mh;
          maskImg = maskCtx.createImageData(mw, mh);
        }

        const pixels = maskImg.data;
        const len = Math.min(scores.length, mw * mh);
        for (let i = 0; i < len; i++) {
          const offset = i * 4;
          pixels[offset] = 255;
          pixels[offset + 1] = 255;
          pixels[offset + 2] = 255;
          pixels[offset + 3] = Math.max(0, Math.min(255, Math.round(scores[i] * 255)));
        }
        maskCtx.putImageData(maskImg, 0, 0);

        fgCtx.clearRect(0, 0, width, height);
        fgCtx.drawImage(video, 0, 0, width, height);
        fgCtx.globalCompositeOperation = "destination-in";
        fgCtx.drawImage(maskCanvas, 0, 0, width, height);
        fgCtx.globalCompositeOperation = "source-over";

        outCtx.drawImage(fgCanvas, 0, 0, width, height);
      }

      result.close();
    }
    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);

  const outputStream = outCanvas.captureStream(24);
  const videoTrack = outputStream.getVideoTracks()[0];
  if (!videoTrack) {
    running = false;
    cancelAnimationFrame(rafId);
    video.remove();
    throw new Error("Gagal membuat video stream blur.");
  }

  return {
    stream: outputStream,
    videoTrack,
    stop: () => {
      running = false;
      cancelAnimationFrame(rafId);
      video.pause();
      video.srcObject = null;
      video.remove();
      videoTrack.stop();
    }
  };
}
