<script lang="ts">
  import Icon from "@iconify/svelte";

  import { resolve } from "$app/paths";

  import WhiteButton from "#lib/components/WhiteButton.svelte";

  interface Props {
    adminName: string;
    loggingOut: boolean;
    onLogout: () => void;
  }

  let { adminName, loggingOut, onLogout }: Props = $props();
</script>

<header class="border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6">
  <div class="mx-auto flex max-w-6xl items-center justify-between gap-4">
    <div class="flex items-center gap-3">
      <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-theme-600 text-white">
        <Icon icon="lucide:video" width="18" />
      </div>
      <div>
        <h1 class="text-sm font-bold text-gray-900">Dashboard Cloudflare Meet</h1>
        <p class="text-xs text-gray-500">Halo, {adminName}</p>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <a
        href={resolve("/meet")}
        class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-100 px-3 text-xs font-semibold text-gray-700 transition hover:bg-gray-200"
      >
        <Icon icon="lucide:external-link" width="14" />
        <span class="hidden sm:inline">Halaman Meet</span>
      </a>

      <WhiteButton onclick={onLogout} loading={loggingOut} class="h-9 px-3 text-xs">
        <Icon icon="lucide:log-out" width="14" />
        <span>Keluar</span>
      </WhiteButton>
    </div>
  </div>
</header>
