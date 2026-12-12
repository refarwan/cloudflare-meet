<script lang="ts">
  import Icon from "@iconify/svelte";

  import FilledButton from "#lib/components/FilledButton.svelte";
  import Textfield from "#lib/components/Textfield.svelte";
  import WhiteButton from "#lib/components/WhiteButton.svelte";

  interface Props {
    initialTokenId: string;
    initialHasApiToken: boolean;
  }

  let { initialTokenId, initialHasApiToken }: Props = $props();

  let tokenId = $state("");
  let apiToken = $state("");
  let hasApiToken = $state(false);
  let saving = $state(false);
  let clearing = $state(false);
  let errorMessage = $state<string | null>(null);
  let successMessage = $state<string | null>(null);

  $effect(() => {
    tokenId = initialTokenId;
    hasApiToken = initialHasApiToken;
  });

  const isActive = $derived(Boolean(tokenId.trim() && hasApiToken));

  async function handleSave(e: Event) {
    e.preventDefault();
    saving = true;
    errorMessage = null;
    successMessage = null;
    try {
      const res = await fetch("/api/settings/turn", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tokenId: tokenId.trim(),
          apiToken: apiToken.trim() || undefined
        })
      });
      const body = (await res.json().catch(() => ({}))) as {
        data?: { tokenId: string; hasApiToken: boolean };
        message?: string;
      };
      if (!res.ok || !body.data) {
        errorMessage = body.message || "Gagal menyimpan pengaturan TURN.";
        return;
      }
      tokenId = body.data.tokenId;
      hasApiToken = body.data.hasApiToken;
      apiToken = "";
      successMessage = "Pengaturan Cloudflare TURN berhasil disimpan.";
    } catch {
      errorMessage = "Terjadi kesalahan saat menyimpan pengaturan.";
    } finally {
      saving = false;
    }
  }

  async function handleClearToken() {
    clearing = true;
    errorMessage = null;
    successMessage = null;
    try {
      const res = await fetch("/api/settings/turn", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tokenId: tokenId.trim(),
          clearApiToken: true
        })
      });
      const body = (await res.json().catch(() => ({}))) as {
        data?: { tokenId: string; hasApiToken: boolean };
        message?: string;
      };
      if (!res.ok || !body.data) {
        errorMessage = body.message || "Gagal menghapus API Token.";
        return;
      }
      hasApiToken = body.data.hasApiToken;
      apiToken = "";
      successMessage = "API Token dihapus. Sistem kembali ke fallback STUN Google.";
    } catch {
      errorMessage = "Terjadi kesalahan saat menghapus API Token.";
    } finally {
      clearing = false;
    }
  }
</script>

<section class="rounded-3xl border border-gray-200/80 bg-white p-6 sm:p-8">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h2 class="text-base font-bold text-gray-900">Pengaturan Cloudflare TURN</h2>
      <p class="mt-1 text-xs text-gray-500">
        Opsional. Disimpan langsung di database D1 tanpa perlu mengatur environment variable.
      </p>
    </div>

    <span
      data-active={isActive}
      class="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 data-[active=true]:border-emerald-200 data-[active=true]:bg-emerald-50 data-[active=true]:text-emerald-700"
    >
      <span
        data-active={isActive}
        class="h-2 w-2 rounded-full bg-gray-400 data-[active=true]:bg-emerald-500"
      ></span>
      {#if isActive}
        <span>TURN Aktif</span>
      {:else}
        <span>Fallback STUN</span>
      {/if}
    </span>
  </div>

  {#if errorMessage}
    <div
      class="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600"
    >
      <Icon icon="lucide:alert-circle" width="16" class="mt-0.5 shrink-0" />
      <span>{errorMessage}</span>
    </div>
  {/if}

  {#if successMessage}
    <div
      class="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"
    >
      <Icon icon="lucide:check-circle-2" width="16" class="mt-0.5 shrink-0" />
      <span>{successMessage}</span>
    </div>
  {/if}

  <form onsubmit={handleSave} class="mt-5 space-y-4">
    <Textfield
      id="turn-token-id"
      label="CLOUDFLARE_TURN_TOKEN_ID"
      bind:value={tokenId}
      placeholder="Masukkan TURN Token ID dari Cloudflare Calls"
      disabled={saving || clearing}
    />

    <Textfield
      id="turn-api-token"
      type="password"
      label="CLOUDFLARE_TURN_API_TOKEN"
      bind:value={apiToken}
      placeholder={hasApiToken
        ? "Token sudah tersimpan — kosongkan jika tidak diubah"
        : "Masukkan API Token dari Cloudflare Calls"}
      disabled={saving || clearing}
      supporting={[
        hasApiToken
          ? "Status: API Token tersimpan aman di D1."
          : "Kosongkan kedua field untuk memakai fallback STUN Google."
      ]}
    />

    <div class="flex flex-col gap-2 sm:flex-row">
      <FilledButton type="submit" loading={saving} disabled={clearing} class="sm:flex-1">
        <Icon icon="lucide:save" width="16" />
        <span>Simpan Pengaturan</span>
      </FilledButton>

      {#if hasApiToken}
        <WhiteButton
          type="button"
          onclick={handleClearToken}
          loading={clearing}
          disabled={saving}
          class="h-12 rounded-xl px-4 text-xs text-red-600 hover:bg-red-50"
        >
          <Icon icon="lucide:trash-2" width="14" />
          <span>Hapus Token</span>
        </WhiteButton>
      {/if}
    </div>
  </form>
</section>
