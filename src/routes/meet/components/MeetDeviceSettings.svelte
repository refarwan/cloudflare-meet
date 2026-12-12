<script lang="ts">
  import Icon from "@iconify/svelte";

  import WhiteButton from "#lib/components/WhiteButton.svelte";

  import type { MediaDeviceOption } from "../utils/meet-media.ts";

  interface Props {
    open: boolean;
    audioInputs: MediaDeviceOption[];
    videoInputs: MediaDeviceOption[];
    audioOutputs: MediaDeviceOption[];
    selectedMicId: string;
    selectedCameraId: string;
    selectedSpeakerId: string;
    speakerSupported: boolean;
    onSelectMic: (deviceId: string) => void;
    onSelectCamera: (deviceId: string) => void;
    onSelectSpeaker: (deviceId: string) => void;
    onClose: () => void;
  }

  let {
    open,
    audioInputs,
    videoInputs,
    audioOutputs,
    selectedMicId,
    selectedCameraId,
    selectedSpeakerId,
    speakerSupported,
    onSelectMic,
    onSelectCamera,
    onSelectSpeaker,
    onClose
  }: Props = $props();
</script>

{#if open}
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Pengaturan Perangkat"
    class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-xs"
  >
    <div class="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6">
      <div class="flex items-center justify-between border-b border-gray-100 pb-4">
        <div class="flex items-center gap-2.5">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-xl bg-theme-50 text-theme-600"
          >
            <Icon icon="lucide:sliders-horizontal" width="18" />
          </div>
          <div>
            <h2 class="text-base font-bold text-gray-900">Pengaturan Perangkat</h2>
            <p class="text-xs text-gray-500">Pilih mikrofon, kamera, dan speaker</p>
          </div>
        </div>

        <button
          type="button"
          onclick={onClose}
          aria-label="Tutup"
          class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <Icon icon="lucide:x" width="18" />
        </button>
      </div>

      <div class="mt-5 space-y-4">
        <div class="space-y-1.5">
          <label
            for="meet-select-mic"
            class="flex items-center gap-1.5 text-xs font-semibold text-gray-700"
          >
            <Icon icon="lucide:mic" width="14" class="text-theme-600" />
            <span>Mikrofon</span>
          </label>
          <select
            id="meet-select-mic"
            value={selectedMicId}
            onchange={(e) => onSelectMic((e.currentTarget as HTMLSelectElement).value)}
            disabled={audioInputs.length === 0}
            class="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:border-theme-500 focus:ring-1 focus:ring-theme-500 focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
          >
            {#if audioInputs.length === 0}
              <option value="">Tidak ada mikrofon terdeteksi</option>
            {:else}
              {#each audioInputs as mic (mic.deviceId)}
                <option value={mic.deviceId}>{mic.label}</option>
              {/each}
            {/if}
          </select>
        </div>

        <div class="space-y-1.5">
          <label
            for="meet-select-camera"
            class="flex items-center gap-1.5 text-xs font-semibold text-gray-700"
          >
            <Icon icon="lucide:video" width="14" class="text-theme-600" />
            <span>Kamera</span>
          </label>
          <select
            id="meet-select-camera"
            value={selectedCameraId}
            onchange={(e) => onSelectCamera((e.currentTarget as HTMLSelectElement).value)}
            disabled={videoInputs.length === 0}
            class="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:border-theme-500 focus:ring-1 focus:ring-theme-500 focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
          >
            {#if videoInputs.length === 0}
              <option value="">Tidak ada kamera terdeteksi</option>
            {:else}
              {#each videoInputs as cam (cam.deviceId)}
                <option value={cam.deviceId}>{cam.label}</option>
              {/each}
            {/if}
          </select>
        </div>

        <div class="space-y-1.5">
          <label
            for="meet-select-speaker"
            class="flex items-center gap-1.5 text-xs font-semibold text-gray-700"
          >
            <Icon icon="lucide:volume-2" width="14" class="text-theme-600" />
            <span>Speaker</span>
          </label>
          {#if speakerSupported && audioOutputs.length > 0}
            <select
              id="meet-select-speaker"
              value={selectedSpeakerId}
              onchange={(e) => onSelectSpeaker((e.currentTarget as HTMLSelectElement).value)}
              class="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:border-theme-500 focus:ring-1 focus:ring-theme-500 focus:outline-none"
            >
              {#each audioOutputs as spk (spk.deviceId)}
                <option value={spk.deviceId}>{spk.label}</option>
              {/each}
            </select>
          {:else}
            <div
              class="flex h-11 items-center rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-500"
            >
              Menggunakan speaker default perangkat
            </div>
          {/if}
        </div>
      </div>

      <div class="mt-6 flex justify-end">
        <WhiteButton onclick={onClose} class="h-10 rounded-xl px-5">Selesai</WhiteButton>
      </div>
    </div>
  </div>
{/if}
